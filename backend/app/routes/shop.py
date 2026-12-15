import logging

from flask import Blueprint, g, jsonify, request
from sqlalchemy import func, select

from ..config import Config
from ..extensions import db
from ..models import EventClock, Order, iso, now
from ..services import crypto, sales
from ..services.fulfillment import fulfill_order
from ..utils import err, login_required

bp = Blueprint("shop", __name__, url_prefix="/api")
log = logging.getLogger(__name__)

@bp.get("/public/stats")
def public_stats():
    raised, sold = db.session.execute(
        select(func.coalesce(func.sum(Order.amount_usd), 0), func.coalesce(func.sum(Order.quantity), 0))
        .where(Order.status == "paid")).one()
    return jsonify(total_raised=str(raised), tickets_sold=int(sold))

@bp.get("/catalog")
def catalog():
    return jsonify(
        items=[{"sku": "ticket", "name": "Ticket", "description": "A single ticket credited to your account.",
                "unit_price_usd": str(Config.PRICE), "max_per_order": Config.MAX_PER_ORDER}],
        coins=crypto.public_list(), **sales.status())

@bp.post("/orders")
@login_required()
def create_order():
    d = request.get_json(silent=True) or {}
    state = sales.status()
    if state["purchases_halted"]:
        return err(state["halt_message"], 409)
    method = d.get("method")
    try:
        qty = int(d.get("quantity"))
    except (TypeError, ValueError):
        return err("Enter a whole number of tickets.")
    if method not in crypto.COINS:
        return err("Choose a payment method.")
    if not 1 <= qty <= Config.MAX_PER_ORDER:
        return err(f"Quantity must be between 1 and {Config.MAX_PER_ORDER}.")

    order = Order(user_id=g.user.id, quantity=qty, amount_usd=Config.PRICE * qty, method=method)
    db.session.add(order)
    db.session.flush()
    try:
        crypto.prepare(order)
    except crypto.CryptoError as e:
        db.session.rollback()
        return err(str(e), 503)
    except Exception:
        db.session.rollback()
        log.exception("Order creation failed")
        return err("We could not prepare the payment. Please try again.", 502)
    db.session.commit()
    return jsonify(order=order.to_dict()), 201

@bp.get("/orders/<int:order_id>")
@login_required()
def get_order(order_id):
    o = db.session.get(Order, order_id)
    if not o or o.user_id != g.user.id:
        return err("Order not found.", 404)
    if o.status == "pending":
        try:
            if crypto.is_paid(o):
                fulfill_order(o.id)
                db.session.refresh(o)
            elif o.expires_at and o.expires_at < now():
                o.status = "expired"
                db.session.commit()
        except Exception:
            db.session.rollback()
            log.exception("Payment check failed for order %s", order_id)
    return jsonify(order=o.to_dict())

@bp.get("/public/clock")
def public_clock():
    c = db.session.get(EventClock, 1)
    return jsonify(clock={"title": c.title, "target_at": iso(c.target_at)} if c else None, server_now=iso(now()))