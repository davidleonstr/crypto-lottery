from ..extensions import db
from ..models import ShopState, now

DEFAULT_MESSAGE = "Ticket purchases are temporarily paused."

def status():
    s = db.session.get(ShopState, 1)
    halted = bool(s and s.purchases_halted)
    return {"purchases_halted": halted, "halt_message": (s.halt_message or DEFAULT_MESSAGE) if halted else None}

def _set(halted, admin_id, message):
    s = db.session.get(ShopState, 1) or ShopState(id=1)
    s.purchases_halted, s.halt_message = halted, message
    s.updated_by, s.updated_at = admin_id, now()
    db.session.add(s)
    db.session.commit()
    return status()

def halt_purchases(admin_id, message=None):
    """Stops new orders. Orders already created can still be paid and fulfilled."""
    return _set(True, admin_id, (message or "").strip()[:255] or None)

def resume_purchases(admin_id):
    return _set(False, admin_id, None)
