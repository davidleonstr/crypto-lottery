import logging

from email_validator import EmailNotValidError, validate_email
from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token
from werkzeug.security import check_password_hash, generate_password_hash

from ..extensions import db
from ..models import User, now
from ..services import codes
from ..utils import err

bp = Blueprint("auth", __name__, url_prefix="/api/auth")
log = logging.getLogger(__name__)
GENERIC_SENT = "If the account exists, a code has been sent to that address."


def _body():
    return request.get_json(silent=True) or {}

def _email(raw):
    try:
        return validate_email((raw or "").strip(), check_deliverability=False).normalized.lower()
    except EmailNotValidError:
        return None

def _send(user, purpose):
    try:
        codes.issue_and_send(user, purpose)
        return True
    except Exception:
        log.exception("Could not send %s code", purpose)
        return False

@bp.post("/register")
def register():
    d = _body()
    email, pw = _email(d.get("email")), d.get("password") or ""
    if not email:
        return err("Enter a valid email address.")
    if len(pw) < 8:
        return err("Password must be at least 8 characters.")
    user = User.query.filter_by(email=email).first()
    if user and user.is_verified:
        return err("An account with this email already exists.", 409)
    if not user:
        user = User(email=email, password_hash="")
        db.session.add(user)
    user.password_hash = generate_password_hash(pw)
    db.session.commit()
    if not _send(user, "verify"):
        return err("We could not send the verification email. Try again shortly.", 502)
    return jsonify(message="Verification code sent."), 201

@bp.post("/verify")
def verify():
    d = _body()
    user = User.query.filter_by(email=_email(d.get("email")) or "").first()
    if not user or not codes.check(user, "verify", d.get("code")):
        return err("That code is invalid or has expired.")
    user.is_verified = True
    db.session.commit()
    return jsonify(message="Email verified. You can now sign in.")

@bp.post("/resend")
def resend():
    user = User.query.filter_by(email=_email(_body().get("email")) or "").first()
    if user and not user.is_verified:
        _send(user, "verify")
    return jsonify(message=GENERIC_SENT)

@bp.post("/login")
def login():
    d = _body()
    email = _email(d.get("email")) or ""
    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, d.get("password") or ""):
        return err("Incorrect email or password.", 401)
    if not user.is_active:
        return err("This account has been suspended.", 403)
    if not user.is_verified:
        _send(user, "verify")
        return err("Verify your email to continue. We sent you a new code.", 403, code="not_verified")
    user.last_login_at = now()
    db.session.commit()
    return jsonify(token=create_access_token(identity=str(user.id)), user=user.to_dict())

@bp.post("/forgot")
def forgot():
    user = User.query.filter_by(email=_email(_body().get("email")) or "").first()
    if user and user.is_active:
        _send(user, "reset")
    return jsonify(message=GENERIC_SENT)

@bp.post("/reset")
def reset():
    d = _body()
    pw = d.get("password") or ""
    if len(pw) < 8:
        return err("Password must be at least 8 characters.")
    user = User.query.filter_by(email=_email(d.get("email")) or "").first()
    if not user or not codes.check(user, "reset", d.get("code")):
        return err("That code is invalid or has expired.")
    user.password_hash = generate_password_hash(pw)
    user.is_verified = True  # they proved control of the mailbox
    db.session.commit()
    return jsonify(message="Password updated. You can now sign in.")
