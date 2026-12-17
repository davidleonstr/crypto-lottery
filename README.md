# Crypto Lottery

[![Python](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/)
[![Node.js](https://img.shields.io/badge/node.js-18+-green.svg)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/postgresql-14+-blue.svg)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## Setup (identical on Windows and Linux)
1. Create the database: `createdb tickets` (or use pgAdmin), then set `DATABASE_URL` in `.env`.
2. Fill in the rest of `.env` (every secret lives there, nothing is hard-coded).
3. Create tables and the first administrator (run from the `backend` folder):

```
cd backend
flask --app wsgi init-db      # on an existing database from the earlier version, drop the tables first
flask --app wsgi create-admin
```
4. Start everything from the project root: `python dev.py` → http://localhost:5173
5. Further administrators are added from **Admin → Administrators**.

Production: `cd frontend && npm run build`, serve `frontend/dist` with any web server (proxy `/api` to Flask), and run
`waitress-serve --port=5000 wsgi:app` from `backend`.

## Data model
- `orders`: one row per transaction (quantity, amount, coin id, status, deposit address, quoted amount and rate).
- `tickets`: **one row per ticket**, even for bulk purchases (a 500-ticket order inserts 500 rows, in one statement).
- Total raised = sum of paid orders (equals count of tickets × price).

## Purchase flow
`fulfill_order()` (services/fulfillment.py) is the single, idempotent place where an order becomes paid: it locks the order row, inserts the ticket rows, commits, then sends **one** receipt email with the total quantity.

## Payments (crypto only)
Each order gets a unique deposit address, the USD price is locked at order creation (CoinGecko rate) and the buyer's order page polls every 15 s. Underpaid by more than 0.5% or late transfers can be resolved with **Admin → Orders → Mark paid**.

| Family | Coins | Key in `.env` | Detection |
|---|---|---|---|
| Bitcoin | BTC | `BTC_ZPUB` | Esplora API |
| Bitcoin-family | LTC, DOGE, BCH, DASH, ZEC (transparent) | `LTC_XPUB`, `DOGE_XPUB`, … | Blockchair API |
| EVM (one key for all) | ETH, BNB, POL, AVAX, ETC, ETH on Arbitrum / Optimism / Base, plus USDT and USDC on ETH, BSC, Polygon, Arbitrum, Optimism, Base | `EVM_XPUB` + `<CHAIN>_RPC_URL` | JSON-RPC (native balance or ERC-20 `balanceOf`) |
| Tron | TRX, USDT (TRC-20) | `TRON_XPUB` | TronGrid |
| Monero | XMR | `XMR_WALLET_RPC_URL` | monero-wallet-rpc, one subaddress per order |

Notes
- Only public keys are stored: the server can create addresses but never spend. Export the account-level extended public key from your wallet, in the format of each coin.
- A coin shows up at checkout only when its `.env` settings are present.
- Add another coin or token by adding one line in `backend/app/services/crypto.py` (`_add(...)` or a row in `EVM_TOKENS`).
- **Verify every token contract address** in `EVM_TOKENS` against the issuer's official documentation before accepting real money.
- Not supported: coins that need a memo/tag or cannot derive addresses from a public key (Solana, XRP, TON, Cardano, …).
- Detection code for each family was written against the providers' documented APIs but has not been run against live networks: test each coin you enable with a small payment first.

## Gmail SMTP
Enable 2-step verification on the Gmail account, create an **App Password**, and put it in `GMAIL_APP_PASSWORD`.

## Before going live (not included in this architecture pass)
Rate limiting on auth endpoints, HTTPS, a database migration tool (Flask-Migrate), a legal review of the Terms and conditions and Data usage policy pages (they are drafts, see below), and a review of donation and crypto regulations for your jurisdiction.

## Halting purchases and notifications
- **Admin → Overview** halts or resumes purchases (`halt_purchases` / `resume_purchases` in `services/sales.py`). Orders created before a halt can still be paid and are fulfilled.
- **Admin → Notifications** sends in-app notifications to all verified users or specific accounts. The header bell checks every 30 s.

## Public pages
- `/about` explains the project, `/terms` is the Terms and conditions, `/data-usage` is the Data usage policy. They are linked from the footer and from the sign-up form (the sign-up checkbox is enforced in the browser only; consent is not stored in the database).
- Text lives in `frontend/src/pages/About.jsx`, `Terms.jsx`, `Privacy.jsx`. Operator name, contact e-mail, governing jurisdiction and the "last updated" date come from `frontend/src/config/organization.js` (`legalName`, `email`, `jurisdiction`, `legalUpdated`).
- The Terms and Data usage texts are drafts that describe how this code behaves. Have a lawyer review them for your jurisdiction (lottery / gambling law, consumer law, GDPR-style rules) before taking real money, and update them whenever the data you collect or the draw rules change.
