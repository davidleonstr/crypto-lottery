from functools import wraps

from flask import g, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from .extensions import db
from .models import User

def err(message, status=400, **extra):
    return jsonify(error=message, **extra), status

def login_required(admin=False):
    def deco(fn):
        @wraps(fn)
        def wrapper(*a, **kw):
            verify_jwt_in_request()
            user = db.session.get(User, int(get_jwt_identity()))
            if not user or not user.is_active or not user.is_verified:
                return err("Your session is no longer valid.", 401)
            if admin and not user.is_admin:
                return err("Administrator access required.", 403)
            g.user = user
            return fn(*a, **kw)
        return wrapper
    return deco

def paginate(query, page, per_page=25):
    page = max(int(page or 1), 1)
    total = query.order_by(None).count() if hasattr(query, "order_by") else 0
    items = query.limit(per_page).offset((page - 1) * per_page).all()
    return items, {"total": total, "page": page, "pages": max((total + per_page - 1) // per_page, 1)}
