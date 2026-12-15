from flask import current_app
from sqlalchemy import func, insert, select

from ..extensions import db
from ..models import Ticket, Order, now
from .crypto import label
from .mailer import send_async, wrap_html

def fulfill_order(order_id):
    """Idempotent: marks the order paid and credits one DB row per ticket."""
    order = db.session.execute(select(Order).where(Order.id == order_id).with_for_update()).scalar_one()
    if order.status == "paid":
        db.session.rollback()
        return False
    order.status = "paid"
    order.paid_at = now()
    unit = order.amount_usd / order.quantity
    db.session.execute(insert(Ticket), [
        {"user_id": order.user_id, "order_id": order.id, "price_usd": unit, "created_at": order.paid_at}
        for _ in range(order.quantity)
    ])
    db.session.commit()

    total = db.session.scalar(select(func.count(Ticket.id)).where(Ticket.user_id == order.user_id))
    q, method = order.quantity, label(order.method)
    noun = "ticket" if q == 1 else "tickets"
    text = (f"Thank you. We received your payment.\n\nOrder #{order.id}\nQuantity: {q} {noun}\n"
            f"Total: ${order.amount_usd:.2f} USD\nMethod: {method}\n\nYour account now holds {total} tickets in total.")
    html = wrap_html("Payment received", f"""<p>Thank you. We received your payment.</p>
<table style="border-collapse:collapse;margin:16px 0;font-size:14px">
<tr><td style="padding:6px 24px 6px 0;color:#5f6368">Order</td><td>#{order.id}</td></tr>
<tr><td style="padding:6px 24px 6px 0;color:#5f6368">Quantity</td><td>{q} {noun}</td></tr>
<tr><td style="padding:6px 24px 6px 0;color:#5f6368">Total</td><td>${order.amount_usd:.2f} USD</td></tr>
<tr><td style="padding:6px 24px 6px 0;color:#5f6368">Method</td><td>{method}</td></tr></table>
<p>Your account now holds <b>{total}</b> tickets in total.</p>""")
    send_async(current_app._get_current_object(), order.user.email, f"Payment received: {q} {noun}", text, html)
    return True
