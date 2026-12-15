"""
Self-custodial multi-coin payments. Every order gets its own unique deposit address.

Families
  esplora     Bitcoin (BIP84, mempool.space-compatible API)
  blockchair  Litecoin, Dogecoin, Bitcoin Cash, Dash, Zcash (transparent)  -> Blockchair API
  evm         ETH, BNB, POL, AVAX, ETC, ETH on Arbitrum/Optimism/Base + USDT/USDC tokens -> JSON-RPC
  tron        TRX and USDT (TRC-20) -> TronGrid API
  monero      XMR -> monero-wallet-rpc subaddresses

Addresses of UTXO/EVM/Tron coins come from an extended PUBLIC key in .env: no private keys on the server.
A coin is offered at checkout only when its settings exist in .env.
To add a coin, add one _add(...) line (or one row in a table below).
"""
import os
import time
from datetime import timedelta
from decimal import ROUND_UP, Decimal

import requests

from ..config import Config
from ..models import now

TOLERANCE = Decimal("0.995")  # accept up to 0.5% under the quoted amount
COINS = {}
_rates = {}

class CryptoError(Exception):
    pass

def _add(cid, name, symbol, family, cg, dp, network=None, **kw):
    COINS[cid] = dict(id=cid, name=name, symbol=symbol, family=family, cg=cg, dp=dp,
                      network=network or name, **kw)

# ---------- registry ----------
_add("btc", "Bitcoin", "BTC", "esplora", "bitcoin", 8, key="BTC_ZPUB")
for cid, name, sym, cg, chain, bip, key in [
    ("ltc", "Litecoin", "LTC", "litecoin", "litecoin", "LITECOIN", "LTC_XPUB"),
    ("doge", "Dogecoin", "DOGE", "dogecoin", "dogecoin", "DOGECOIN", "DOGE_XPUB"),
    ("bch", "Bitcoin Cash", "BCH", "bitcoin-cash", "bitcoin-cash", "BITCOIN_CASH", "BCH_XPUB"),
    ("dash", "Dash", "DASH", "dash", "dash", "DASH", "DASH_XPUB"),
    ("zec", "Zcash (transparent)", "ZEC", "zcash", "zcash", "ZCASH", "ZEC_XPUB"),
]:
    _add(cid, name, sym, "blockchair", cg, 8, key=key, chain=chain, bip=bip)

_add("xmr", "Monero", "XMR", "monero", "monero", 12)

_add("trx", "Tron", "TRX", "tron", "tron", 6, key="TRON_XPUB")
_add("usdt-tron", "Tether", "USDT", "tron", "tether", 6, network="Tron (TRC-20)",
     key="TRON_XPUB", contract="TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t")

# (chain, chain name, native symbol, coingecko id, rpc env var, confirmations)
EVM_CHAINS = [
    ("eth", "Ethereum", "ETH", "ethereum", "ETH_RPC_URL", 12),
    ("bsc", "BNB Smart Chain", "BNB", "binancecoin", "BSC_RPC_URL", 15),
    ("polygon", "Polygon", "POL", "polygon-ecosystem-token", "POLYGON_RPC_URL", 30),
    ("avalanche", "Avalanche C-Chain", "AVAX", "avalanche-2", "AVAX_RPC_URL", 12),
    ("etc", "Ethereum Classic", "ETC", "ethereum-classic", "ETC_RPC_URL", 50),
    ("arbitrum", "Arbitrum One", "ETH", "ethereum", "ARBITRUM_RPC_URL", 10),
    ("optimism", "Optimism", "ETH", "ethereum", "OPTIMISM_RPC_URL", 10),
    ("base", "Base", "ETH", "ethereum", "BASE_RPC_URL", 10),
]
for ch, cname, sym, cg, rpc, confs in EVM_CHAINS:
    cid = sym.lower() if ch in ("eth", "bsc", "polygon", "avalanche", "etc") else f"eth-{ch}"
    cid = {"bsc": "bnb", "polygon": "pol", "avalanche": "avax"}.get(ch, cid)
    _add(cid, f"{cname} ({sym})" if ch not in ("eth", "etc") else cname, sym, "evm", cg, 8,
         network=cname, key="EVM_XPUB", rpc=rpc, confs=confs, chain=ch)

# (symbol, token name, coingecko id, chain, contract, token decimals) -- verify before going live
EVM_TOKENS = [
    ("USDT", "Tether", "tether", "eth", "0xdAC17F958D2ee523a2206206994597C13D831ec7", 6),
    ("USDC", "USD Coin", "usd-coin", "eth", "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", 6),
    ("USDT", "Tether", "tether", "bsc", "0x55d398326f99059fF775485246999027B3197955", 18),
    ("USDC", "USD Coin", "usd-coin", "bsc", "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", 18),
    ("USDT", "Tether", "tether", "polygon", "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", 6),
    ("USDC", "USD Coin", "usd-coin", "polygon", "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", 6),
    ("USDT", "Tether", "tether", "arbitrum", "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", 6),
    ("USDC", "USD Coin", "usd-coin", "arbitrum", "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", 6),
    ("USDT", "Tether", "tether", "optimism", "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", 6),
    ("USDC", "USD Coin", "usd-coin", "optimism", "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", 6),
    ("USDC", "USD Coin", "usd-coin", "base", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 6),
]
_chain = {c[0]: c for c in EVM_CHAINS}
for sym, tname, cg, ch, contract, tdec in EVM_TOKENS:
    _, cname, _, _, rpc, confs = _chain[ch]
    _add(f"{sym.lower()}-{ch}", tname, sym, "evm", cg, 6, network=f"{cname} (token)",
         key="EVM_XPUB", rpc=rpc, confs=confs, chain=ch, contract=contract, tdec=tdec)

# ---------- configuration ----------
def is_enabled(s):
    if s["family"] == "monero":
        return bool(Config.XMR_RPC_URL)
    return bool(os.getenv(s["key"], "")) and (s["family"] != "evm" or bool(os.getenv(s["rpc"], "")))

def public_list():
    return [{"id": s["id"], "name": s["name"], "symbol": s["symbol"], "network": s["network"]}
            for s in COINS.values() if is_enabled(s)]

def label(cid):
    s = COINS.get(cid)
    if not s:
        return cid
    return f"{s['symbol']} on {s['network']}" if s.get("contract") else s["name"]

def usd_rate(cg):
    hit = _rates.get(cg)
    if hit and time.time() - hit[0] < 60:
        return hit[1]
    r = requests.get("https://api.coingecko.com/api/v3/simple/price",
                     params={"ids": cg, "vs_currencies": "usd"}, timeout=15)
    r.raise_for_status()
    rate = Decimal(str(r.json()[cg]["usd"]))
    _rates[cg] = (time.time(), rate)
    return rate

# ---------- address generation ----------
def _xmr(method, params=None):
    auth = None
    if Config.XMR_RPC_USER:
        from requests.auth import HTTPDigestAuth
        auth = HTTPDigestAuth(Config.XMR_RPC_USER, Config.XMR_RPC_PASS)
    r = requests.post(f"{Config.XMR_RPC_URL}/json_rpc", auth=auth, timeout=20,
                      json={"jsonrpc": "2.0", "id": "0", "method": method, "params": params or {}})
    r.raise_for_status()
    body = r.json()
    if "error" in body:
        raise CryptoError(body["error"].get("message", "Monero RPC error"))
    return body["result"]

def _derive(s, index):
    from bip_utils import Bip44, Bip44Changes, Bip44Coins, Bip84, Bip84Coins
    key = os.getenv(s["key"])
    if s["family"] == "esplora":
        ctx = Bip84.FromExtendedKey(key, Bip84Coins.BITCOIN)
    else:
        coin = (getattr(Bip44Coins, s["bip"]) if s["family"] == "blockchair"
                else Bip44Coins.ETHEREUM if s["family"] == "evm" else Bip44Coins.TRON)
        ctx = Bip44.FromExtendedKey(key, coin)
    return ctx.Change(Bip44Changes.CHAIN_EXT).AddressIndex(index).PublicKey().ToAddress()

def prepare(order):
    s = COINS.get(order.method)
    if not s or not is_enabled(s):
        raise CryptoError("That payment method is not available.")
    rate = usd_rate(s["cg"])
    order.crypto_rate_usd = rate
    order.crypto_amount = (order.amount_usd / rate).quantize(Decimal(1).scaleb(-s["dp"]), rounding=ROUND_UP)
    order.expires_at = now() + timedelta(minutes=Config.CRYPTO_TIMEOUT_MIN)
    if s["family"] == "monero":
        res = _xmr("create_address", {"account_index": 0, "label": f"order-{order.id}"})
        order.derivation_index, order.crypto_address = res["address_index"], res["address"]
    else:
        order.derivation_index = order.id
        order.crypto_address = _derive(s, order.id)

# ---------- payment detection (amount confirmed on the order's unique address) ----------
def _json(url, **kw):
    r = requests.get(url, timeout=15, **kw)
    r.raise_for_status()
    return r.json()

def _evm_rpc(url, method, params):
    r = requests.post(url, timeout=15, json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params})
    r.raise_for_status()
    body = r.json()
    if "error" in body:
        raise CryptoError(body["error"].get("message", "RPC error"))
    return body["result"]

def _received(s, order):
    addr, fam = order.crypto_address, s["family"]
    if fam == "esplora":
        d = _json(f"{Config.BTC_API_URL}/address/{addr}")
        return Decimal(d["chain_stats"]["funded_txo_sum"]) / Decimal(10**8)
    if fam == "blockchair":
        params = {"key": os.getenv("BLOCKCHAIR_API_KEY")} if os.getenv("BLOCKCHAIR_API_KEY") else {}
        d = _json(f"https://api.blockchair.com/{s['chain']}/dashboards/address/{addr}", params=params)["data"]
        d = next(iter(d.values()))
        return sum(Decimal(u["value"]) for u in d.get("utxo", []) if u.get("block_id", -1) > 0) / Decimal(10**8)
    if fam == "evm":
        url = os.getenv(s["rpc"])
        tag = hex(max(int(_evm_rpc(url, "eth_blockNumber", []), 16) - s["confs"], 0))
        if s.get("contract"):
            data = "0x70a08231" + addr[2:].lower().rjust(64, "0")
            raw = _evm_rpc(url, "eth_call", [{"to": s["contract"], "data": data}, tag])
            return Decimal(int(raw, 16)) / Decimal(10 ** s["tdec"])
        return Decimal(int(_evm_rpc(url, "eth_getBalance", [addr, tag]), 16)) / Decimal(10**18)
    if fam == "tron":
        headers = {"TRON-PRO-API-KEY": os.getenv("TRONGRID_API_KEY")} if os.getenv("TRONGRID_API_KEY") else {}
        base = os.getenv("TRON_API_URL", "https://api.trongrid.io").rstrip("/")
        rows = _json(f"{base}/v1/accounts/{addr}", headers=headers).get("data", [])
        if not rows:
            return Decimal(0)
        if s.get("contract"):
            tok = next((t for t in rows[0].get("trc20", []) if s["contract"] in t), None)
            return Decimal(tok[s["contract"]]) / Decimal(10**6) if tok else Decimal(0)
        return Decimal(rows[0].get("balance", 0)) / Decimal(10**6)
    res = _xmr("get_balance", {"account_index": 0, "address_indices": [order.derivation_index]})
    sub = next((x for x in res.get("per_subaddress", []) if x["address_index"] == order.derivation_index), None)
    return Decimal(sub["unlocked_balance"]) / Decimal(10**12) if sub else Decimal(0)

def is_paid(order):
    return _received(COINS[order.method], order) >= order.crypto_amount * TOLERANCE

_URI = {"btc": "bitcoin", "ltc": "litecoin", "doge": "dogecoin", "dash": "dash", "zec": "zcash"}

def payment_uri(order):
    if not order.crypto_address or not order.crypto_amount:
        return None
    amt = format(order.crypto_amount.normalize(), "f")
    cid = order.method
    if cid in _URI:
        return f"{_URI[cid]}:{order.crypto_address}?amount={amt}"
    if cid == "bch":
        return f"{order.crypto_address}?amount={amt}"
    if cid == "xmr":
        return f"monero:{order.crypto_address}?tx_amount={amt}"
    if cid == "eth":
        return f"ethereum:{order.crypto_address}?value={int(order.crypto_amount * 10**18)}"
    return order.crypto_address  # tokens and other chains: plain address QR
