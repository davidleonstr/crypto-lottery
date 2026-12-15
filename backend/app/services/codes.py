import hashlib
import hmac
import secrets
from datetime import timedelta

from ..config import Config
from ..extensions import db
from ..models import AuthCode, now
from .mailer import send_mail, wrap_html

MAX_ATTEMPTS = 5

def _hash(code):
    return hmac.new(Config.SECRET_KEY.encode(), code.encode(), hashlib.sha256).hexdigest()

def issue_and_send(user, purpose):
    AuthCode.query.filter_by(user_id=user.id, purpose=purpose, used=False).update({"used": True})
    code = f"{secrets.randbelow(10**6):06d}"
    db.session.add(AuthCode(user_id=user.id, purpose=purpose, code_hash=_hash(code),
                            expires_at=now() + timedelta(minutes=Config.CODE_TTL_MIN)))
    db.session.commit()
    what = "verify your email address" if purpose == "verify" else "reset your password"
    text = f"Use this code to {what}: {code}\nIt expires in {Config.CODE_TTL_MIN} minutes. If you did not request it, ignore this email."
    html = wrap_html("Your verification code" if purpose == "verify" else "Password reset code",
                     f'<p>Use this code to {what}:</p><p style="font-size:32px;letter-spacing:6px;margin:20px 0">{code}</p>'
                     f"<p>It expires in {Config.CODE_TTL_MIN} minutes. If you did not request it, you can ignore this email.</p>")
    send_mail(user.email, "Your verification code" if purpose == "verify" else "Password reset code", text, html)

def check(user, purpose, code):
    row = (AuthCode.query.filter_by(user_id=user.id, purpose=purpose, used=False)
           .order_by(AuthCode.id.desc()).first())
    if not row or row.expires_at < now() or row.attempts >= MAX_ATTEMPTS:
        return False
    row.attempts += 1
    ok = hmac.compare_digest(row.code_hash, _hash((code or "").strip()))
    if ok:
        row.used = True
    db.session.commit()
    return ok
