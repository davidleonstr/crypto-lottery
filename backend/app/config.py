import os
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

def _int(name, default):
    return int(os.getenv(name, default))

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-only-jwt-secret")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=_int("JWT_EXPIRES_HOURS", 12))
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    MAX_CONTENT_LENGTH = 3 * 1024 * 1024  # profile photo upload cap

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
    UPLOAD_DIR = ROOT / "backend" / "uploads" / "avatars"

    PRICE = Decimal(os.getenv("TICKET_PRICE_USD", "1.00"))
    MAX_PER_ORDER = _int("MAX_TICKETS_PER_ORDER", 10000)
    CODE_TTL_MIN = _int("AUTH_CODE_TTL_MINUTES", 15)

    GMAIL_ADDRESS = os.getenv("GMAIL_ADDRESS", "")
    GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")
    MAIL_FROM_NAME = os.getenv("MAIL_FROM_NAME", "") or "Tickets"

    CRYPTO_TIMEOUT_MIN = _int("CRYPTO_ORDER_TIMEOUT_MINUTES", 60)
    BTC_ZPUB = os.getenv("BTC_ZPUB", "")
    BTC_API_URL = os.getenv("BTC_API_URL", "https://mempool.space/api").rstrip("/")
    XMR_RPC_URL = os.getenv("XMR_WALLET_RPC_URL", "").rstrip("/")
    XMR_RPC_USER = os.getenv("XMR_WALLET_RPC_USER", "")
    XMR_RPC_PASS = os.getenv("XMR_WALLET_RPC_PASS", "")
