from datetime import datetime, timedelta

from flask import Blueprint, g, jsonify, request
from sqlalchemy import func, literal_column, or_, select
from werkzeug.security import generate_password_hash

from ..extensions import db
from ..models import Ticket, EmailLog, EventClock, Notification, NotificationRecipient, Order, User, iso, now
from ..services import sales
from ..services.crypto import label
from ..services.fulfillment import fulfill_order
from ..services.mailer import send_bulk, text_to_html, wrap_html
from ..utils import err, login_required, paginate
from flask import current_app
from email_validator import EmailNotValidError, validate_email

bp = Blueprint("admin", __name__, url_prefix="/api/admin")
admin_only = login_required(admin=True)

# Deprecated
def _page(meta, **kw):
    return jsonify(**kw, **meta)

@bp.get("/stats")
@admin_only
def stats():
    paid = Order.status == "paid"
    raised, sold, orders_paid = db.session.execute(
        select(func.coalesce(func.sum(Order.amount_usd), 0), func.coalesce(func.sum(Order.quantity), 0),
               func.count(Order.id)).where(paid)).one()
    day0 = now().replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=29)
    day = func.date_trunc(literal_column("'day'"), Order.paid_at)
    rows = db.session.execute(
        select(day, func.sum(Order.amount_usd), func.sum(Order.quantity))
        .where(paid, Order.paid_at >= day0).group_by(day)).all()
    by_day = {r[0].date(): (r[1], r[2]) for r in rows}
    series = []
    for i in range(30):
        d = (day0 + timedelta(days=i)).date()
        amt, qty = by_day.get(d, (0, 0))
        series.append({"date": d.isoformat(), "amount": float(amt), "tickets": int(qty)})
    methods = db.session.execute(
        select(Order.method, func.count(Order.id), func.sum(Order.amount_usd)).where(paid).group_by(Order.method)).all()
    recent = Order.query.order_by(Order.id.desc()).limit(8).all()
    avg = float(raised) / orders_paid if orders_paid else 0
    return jsonify(
        total_raised=str(raised), tickets_sold=int(sold), orders_paid=orders_paid, avg_order_usd=round(avg, 2),
        orders_pending=db.session.scalar(select(func.count(Order.id)).where(Order.status == "pending")),
        users_total=db.session.scalar(select(func.count(User.id))),
        users_verified=db.session.scalar(select(func.count(User.id)).where(User.is_verified)),
        users_7d=db.session.scalar(select(func.count(User.id)).where(User.created_at >= now() - timedelta(days=7))),
        buyers=db.session.scalar(select(func.count(func.distinct(Order.user_id))).where(paid)),
        series=series,
        by_method=[{"method": m, "name": label(m), "orders": c, "amount": str(a)} for m, c, a in methods],
        recent_orders=[o.to_dict(admin=True) for o in recent])

@bp.get("/users")
@admin_only
def users():
    bc = select(Ticket.user_id, func.count().label("n")).group_by(Ticket.user_id).subquery()
    q = db.session.query(User, func.coalesce(bc.c.n, 0)).outerjoin(bc, bc.c.user_id == User.id)
    s = (request.args.get("search") or "").strip().lower()
    if s:
        q = q.filter(User.email.ilike(f"%{s}%"))
    total = q.count()
    page = max(int(request.args.get("page", 1)), 1)
    rows = q.order_by(User.id.desc()).limit(25).offset((page - 1) * 25).all()
    return jsonify(users=[{**u.to_dict(), "tickets": n} for u, n in rows],
                   total=total, page=page, pages=max((total + 24) // 25, 1))

@bp.patch("/users/<int:uid>")
@admin_only
def update_user(uid):
    u = db.session.get(User, uid)
    if not u:
        return err("User not found.", 404)
    if u.id == g.user.id:
        return err("You cannot change your own status.")
    u.is_active = bool((request.get_json(silent=True) or {}).get("is_active"))
    db.session.commit()
    return jsonify(user=u.to_dict())

@bp.get("/orders")
@admin_only
def orders():
    q = db.session.query(Order).join(User)
    for field in ("status", "method"):
        v = request.args.get(field)
        if v:
            q = q.filter(getattr(Order, field) == v)
    s = (request.args.get("search") or "").strip().lower()
    if s:
        q = q.filter(User.email.ilike(f"%{s}%"))
    total = q.count()
    page = max(int(request.args.get("page", 1)), 1)
    rows = q.order_by(Order.id.desc()).limit(25).offset((page - 1) * 25).all()
    return jsonify(orders=[o.to_dict(admin=True) for o in rows],
                   total=total, page=page, pages=max((total + 24) // 25, 1))

@bp.post("/orders/<int:oid>/mark-paid")
@admin_only
def mark_paid(oid):
    o = db.session.get(Order, oid)
    if not o:
        return err("Order not found.", 404)
    fulfill_order(o.id)
    db.session.refresh(o)
    return jsonify(order=o.to_dict(admin=True))

@bp.post("/email")
@admin_only
def send_email():
    d = request.get_json(silent=True) or {}
    subject, body, scope = (d.get("subject") or "").strip(), (d.get("body") or "").strip(), d.get("scope")
    if not subject or not body:
        return err("Subject and message are required.")
    if scope == "all":
        recipients = [e for (e,) in db.session.execute(
            select(User.email).where(User.is_verified, User.is_active))]
    elif scope == "selected":
        recipients = []
        for raw in d.get("emails") or []:
            try:
                recipients.append(validate_email(raw.strip(), check_deliverability=False).normalized.lower())
            except EmailNotValidError:
                return err(f"'{raw}' is not a valid email address.")
        recipients = list(dict.fromkeys(recipients))
    else:
        return err("Choose who should receive this email.")
    if not recipients:
        return err("There are no recipients.")
    row = EmailLog(sent_by=g.user.id, scope=scope, subject=subject, recipients=len(recipients))
    db.session.add(row)
    db.session.commit()
    send_bulk(current_app._get_current_object(), recipients, subject, body,
              wrap_html(subject, f"<p>{text_to_html(body)}</p>"), row.id)
    return jsonify(message=f"Sending to {len(recipients)} recipient(s).", log=row.to_dict()), 202

@bp.get("/emails")
@admin_only
def email_log():
    rows = EmailLog.query.order_by(EmailLog.id.desc()).limit(50).all()
    return jsonify(emails=[r.to_dict() for r in rows])

@bp.get("/admins")
@admin_only
def list_admins():
    rows = User.query.filter_by(role="admin").order_by(User.id).all()
    return jsonify(admins=[u.to_dict() for u in rows])

@bp.post("/admins")
@admin_only
def create_admin():
    d = request.get_json(silent=True) or {}
    try:
        email = validate_email((d.get("email") or "").strip(), check_deliverability=False).normalized.lower()
    except EmailNotValidError:
        return err("Enter a valid email address.")
    pw = d.get("password") or ""
    if len(pw) < 8:
        return err("Password must be at least 8 characters.")
    u = User.query.filter_by(email=email).first()
    if u:
        u.role, u.is_verified, u.is_active = "admin", True, True
    else:
        u = User(email=email, password_hash=generate_password_hash(pw), role="admin", is_verified=True)
        db.session.add(u)
    db.session.commit()
    return jsonify(admin=u.to_dict()), 201

@bp.delete("/admins/<int:uid>")
@admin_only
def remove_admin(uid):
    u = db.session.get(User, uid)
    if not u or not u.is_admin:
        return err("Administrator not found.", 404)
    if u.id == g.user.id:
        return err("You cannot remove your own administrator access.")
    u.role = "user"
    db.session.commit()
    return jsonify(ok=True)

@bp.get("/purchases")
@admin_only
def purchases_status():
    return jsonify(sales.status())

@bp.post("/purchases/halt")
@admin_only
def halt():
    return jsonify(sales.halt_purchases(g.user.id, (request.get_json(silent=True) or {}).get("message")))

@bp.post("/purchases/resume")
@admin_only
def resume():
    return jsonify(sales.resume_purchases(g.user.id))

@bp.post("/notifications")
@admin_only
def send_notification():
    d = request.get_json(silent=True) or {}
    title, body = (d.get("title") or "").strip(), (d.get("body") or "").strip()
    if not title or not body or len(title) > 120 or len(body) > 2000:
        return err("Enter a title (up to 120 characters) and a message (up to 2000).")
    q = select(User.id, User.email).where(User.is_verified, User.is_active)
    if d.get("scope") == "selected":
        wanted = {e.strip().lower() for e in d.get("emails") or []}
        rows = db.session.execute(q.where(User.email.in_(wanted))).all()
        missing = wanted - {r.email for r in rows}
        if missing:
            return err("No active, verified account for: " + ", ".join(sorted(missing)))
    elif d.get("scope") == "all":
        rows = db.session.execute(q).all()
    else:
        return err("Choose who should receive this notification.")
    if not rows:
        return err("There are no recipients.")
    n = Notification(sent_by=g.user.id, title=title, body=body)
    db.session.add(n)
    db.session.flush()
    db.session.add_all(NotificationRecipient(notification_id=n.id, user_id=r.id) for r in rows)
    db.session.commit()
    return jsonify(message=f"Notification sent to {len(rows)} user(s)."), 201

@bp.get("/notifications")
@admin_only
def notification_log():
    R = NotificationRecipient
    rows = db.session.execute(
        select(Notification, func.count(R.user_id), func.count(R.read_at))
        .join(R, R.notification_id == Notification.id)
        .group_by(Notification.id).order_by(Notification.id.desc()).limit(50)).all()
    return jsonify(notifications=[{"id": n.id, "title": n.title, "created_at": iso(n.created_at),
                                   "recipients": total, "read": read} for n, total, read in rows])

@bp.put("/clock")
@admin_only
def set_clock():
    d = request.get_json(silent=True) or {}
    title = (d.get("title") or "").strip()
    try:
        target = datetime.fromisoformat(d.get("target_at") or "")
    except (TypeError, ValueError):
        return err("Choose a valid date and time.")
    if not title or len(title) > 120 or not target.tzinfo:
        return err("Enter a title (up to 120 characters), a date and a time.")
    c = db.session.get(EventClock, 1) or EventClock(id=1)
    c.title, c.target_at = title, target
    db.session.add(c)
    db.session.commit()
    return jsonify(message="Clock saved.")

@bp.delete("/clock")
@admin_only
def remove_clock():
    EventClock.query.delete()
    db.session.commit()
    return jsonify(message="Clock removed.")