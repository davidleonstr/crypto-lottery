import uuid

from flask import Blueprint, g, jsonify, request, send_from_directory
from PIL import Image, ImageOps
from sqlalchemy import func, select

from ..config import Config
from ..extensions import db
from ..models import Notification, NotificationRecipient, Order, Ticket, iso, now
from ..utils import err, login_required

bp = Blueprint("me", __name__, url_prefix="/api")

def _remove_photo(user):
    if user.photo_filename:
        (Config.UPLOAD_DIR / user.photo_filename).unlink(missing_ok=True)
        user.photo_filename = None

@bp.get("/me")
@login_required()
def me():
    n = db.session.scalar(select(func.count(Ticket.id)).where(Ticket.user_id == g.user.id))
    return jsonify(user=g.user.to_dict(), tickets=n)

@bp.post("/me/photo")
@login_required()
def upload_photo():
    f = request.files.get("photo")
    if not f:
        return err("Choose an image to upload.")
    try:
        img = ImageOps.exif_transpose(Image.open(f.stream)).convert("RGB")
        img = ImageOps.fit(img, (256, 256))
    except Exception:
        return err("That file is not a valid image (use JPG, PNG, GIF or WebP).")
    name = f"{uuid.uuid4().hex}.jpg"
    img.save(Config.UPLOAD_DIR / name, "JPEG", quality=88)
    _remove_photo(g.user)
    g.user.photo_filename = name
    db.session.commit()
    return jsonify(user=g.user.to_dict())

@bp.delete("/me/photo")
@login_required()
def delete_photo():
    _remove_photo(g.user)
    db.session.commit()
    return jsonify(user=g.user.to_dict())

@bp.get("/me/orders")
@login_required()
def my_orders():
    rows = Order.query.filter_by(user_id=g.user.id).order_by(Order.id.desc()).limit(200).all()
    return jsonify(orders=[o.to_dict() for o in rows])

@bp.get("/uploads/avatars/<path:name>")
def avatar(name):
    return send_from_directory(Config.UPLOAD_DIR, name, max_age=86400)

@bp.get("/me/notifications")
@login_required()
def my_notifications():
    R = NotificationRecipient
    rows = db.session.execute(
        select(Notification, R.read_at).join(R, R.notification_id == Notification.id)
        .where(R.user_id == g.user.id).order_by(Notification.id.desc()).limit(100)).all()
    unread = db.session.scalar(select(func.count()).select_from(R).where(R.user_id == g.user.id, R.read_at.is_(None)))
    return jsonify(unread=unread, notifications=[
        {"id": n.id, "title": n.title, "body": n.body, "created_at": iso(n.created_at), "read": bool(at)}
        for n, at in rows])

@bp.post("/me/notifications/read")
@login_required()
def read_notifications():
    NotificationRecipient.query.filter_by(user_id=g.user.id, read_at=None).update({"read_at": now()})
    db.session.commit()
    return jsonify(ok=True)
