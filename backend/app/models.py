from datetime import datetime, timezone

from .extensions import db

def now():
    return datetime.now(timezone.utc)

def iso(dt):
    return dt.isoformat() if dt else None

class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    is_verified = db.Column(db.Boolean, nullable=False, default=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    role = db.Column(db.String(16), nullable=False, default="user")  # user | admin
    photo_filename = db.Column(db.String(128))
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)
    last_login_at = db.Column(db.DateTime(timezone=True))

    @property
    def is_admin(self):
        return self.role == "admin"

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "role": self.role,
            "is_verified": self.is_verified,
            "is_active": self.is_active,
            "photo_url": f"/api/uploads/avatars/{self.photo_filename}" if self.photo_filename else None,
            "created_at": iso(self.created_at),
            "last_login_at": iso(self.last_login_at),
        }

class Order(db.Model):
    """One payment transaction (may cover many tickets)."""
    __tablename__ = "orders"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    quantity = db.Column(db.Integer, nullable=False)
    amount_usd = db.Column(db.Numeric(12, 2), nullable=False)
    method = db.Column(db.String(24), nullable=False)  # coin id from services/crypto.py
    status = db.Column(db.String(16), nullable=False, default="pending", index=True)  # pending | paid | expired
    provider_ref = db.Column(db.String(128))
    crypto_address = db.Column(db.String(128))
    crypto_amount = db.Column(db.Numeric(38, 18))
    crypto_rate_usd = db.Column(db.Numeric(18, 6))
    derivation_index = db.Column(db.Integer)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)
    paid_at = db.Column(db.DateTime(timezone=True))
    expires_at = db.Column(db.DateTime(timezone=True))
    user = db.relationship("User")

    def to_dict(self, admin=False):
        d = {
            "id": self.id,
            "quantity": self.quantity,
            "amount_usd": str(self.amount_usd),
            "method": self.method,
            "status": self.status,
            "created_at": iso(self.created_at),
            "paid_at": iso(self.paid_at),
        }
        from .services.crypto import COINS, label, payment_uri
        coin = COINS.get(self.method, {})
        d.update(
            method_name=label(self.method),
            symbol=coin.get("symbol", ""),
            network=coin.get("network", ""),
            crypto_address=self.crypto_address,
            crypto_amount=format(self.crypto_amount.normalize(), "f") if self.crypto_amount else None,
            payment_uri=payment_uri(self),
            expires_at=iso(self.expires_at),
        )
        if admin:
            d["user_email"] = self.user.email
            d["provider_ref"] = self.provider_ref
        return d

class Ticket(db.Model):
    """Every ticket is its own row, even when bought in bulk."""
    __tablename__ = "tickets"
    id = db.Column(db.BigInteger, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=False, index=True)
    price_usd = db.Column(db.Numeric(12, 2), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)

class AuthCode(db.Model):
    __tablename__ = "auth_codes"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    purpose = db.Column(db.String(16), nullable=False)  # verify | reset
    code_hash = db.Column(db.String(64), nullable=False)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False)
    attempts = db.Column(db.Integer, nullable=False, default=0)
    used = db.Column(db.Boolean, nullable=False, default=False)

class EmailLog(db.Model):
    __tablename__ = "email_logs"
    id = db.Column(db.Integer, primary_key=True)
    sent_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    scope = db.Column(db.String(16), nullable=False)  # all | selected
    subject = db.Column(db.String(255), nullable=False)
    recipients = db.Column(db.Integer, nullable=False, default=0)
    delivered = db.Column(db.Integer, nullable=False, default=0)
    failed = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)

    def to_dict(self):
        return {c: (iso(getattr(self, c)) if c == "created_at" else getattr(self, c))
                for c in ("id", "scope", "subject", "recipients", "delivered", "failed", "created_at")}

class ShopState(db.Model):
    """Single row (id=1) holding shop-wide switches."""
    __tablename__ = "shop_state"
    id = db.Column(db.Integer, primary_key=True)
    purchases_halted = db.Column(db.Boolean, nullable=False, default=False)
    halt_message = db.Column(db.String(255))
    updated_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)

class Notification(db.Model):
    __tablename__ = "notifications"
    id = db.Column(db.Integer, primary_key=True)
    sent_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    title = db.Column(db.String(120), nullable=False)
    body = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)

class NotificationRecipient(db.Model):
    __tablename__ = "notification_recipients"
    notification_id = db.Column(db.Integer, db.ForeignKey("notifications.id"), primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), primary_key=True, index=True)
    read_at = db.Column(db.DateTime(timezone=True))

class EventClock(db.Model):
    """Single row (id=1): the announcement countdown shown on the site."""
    __tablename__ = "event_clock"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False)
    target_at = db.Column(db.DateTime(timezone=True), nullable=False)

class Issue(db.Model):
    __tablename__ = "issues"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    subject = db.Column(db.String(120), nullable=False)
    status = db.Column(db.String(10), nullable=False, default="open")  # open | answered | closed
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)

class IssueMessage(db.Model):
    __tablename__ = "issue_messages"
    id = db.Column(db.Integer, primary_key=True)
    issue_id = db.Column(db.Integer, db.ForeignKey("issues.id"), nullable=False, index=True)
    from_admin = db.Column(db.Boolean, nullable=False, default=False)
    author_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    body = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now)