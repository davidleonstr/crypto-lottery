from flask import Blueprint, abort, g, jsonify, request
from sqlalchemy import select

from ..extensions import db
from ..models import Issue, IssueMessage, Notification, NotificationRecipient, User, iso, now
from ..utils import err, login_required

bp = Blueprint("support", __name__, url_prefix="/api")

def _text(key, limit):
    value = ((request.get_json(silent=True) or {}).get(key) or "").strip()
    return value if len(value) <= limit else ""

def _find(issue_id, admin):
    issue = db.session.get(Issue, issue_id)
    if not issue or (not admin and issue.user_id != g.user.id):
        abort(404, "Issue not found.")
    return issue

def _dict(i, email=None):
    return {"id": i.id, "subject": i.subject, "status": i.status, "updated_at": iso(i.updated_at), "email": email}

def _list(admin):
    q = select(Issue, User.email).join(User, User.id == Issue.user_id).order_by(Issue.updated_at.desc()).limit(200)
    if not admin:
        q = q.where(Issue.user_id == g.user.id)
    return jsonify(issues=[_dict(i, email) for i, email in db.session.execute(q).all()])

def _show(admin, issue_id):
    issue = _find(issue_id, admin)
    rows = IssueMessage.query.filter_by(issue_id=issue.id).order_by(IssueMessage.id).all()
    return jsonify(issue=_dict(issue), messages=[
        {"id": m.id, "from_admin": m.from_admin, "body": m.body, "created_at": iso(m.created_at)} for m in rows])

def _reply(admin, issue_id):
    issue, body = _find(issue_id, admin), _text("body", 2000)
    if not body:
        return err("Write a message of up to 2000 characters.")
    db.session.add(IssueMessage(issue_id=issue.id, author_id=g.user.id, from_admin=admin, body=body))
    issue.status, issue.updated_at = ("answered" if admin else "open"), now()
    if admin:
        n = Notification(sent_by=g.user.id, title=f"Reply to your issue #{issue.id}",
                         body="Open the Support page to read it.")
        db.session.add(n)
        db.session.flush()
        db.session.add(NotificationRecipient(notification_id=n.id, user_id=issue.user_id))
    db.session.commit()
    return jsonify(ok=True)

for prefix, admin in (("/issues", False), ("/admin/issues", True)):
    for rule, method, view in (("", "GET", _list), ("/<int:issue_id>", "GET", _show),
                               ("/<int:issue_id>/reply", "POST", _reply)):
        handler = lambda admin=admin, view=view, **kw: view(admin, **kw)
        bp.add_url_rule(prefix + rule, f"{view.__name__}_{admin}", login_required(admin=admin)(handler), methods=[method])

@bp.post("/issues")
@login_required()
def create_issue():
    subject, body = _text("subject", 120), _text("body", 2000)
    if not subject or not body:
        return err("Enter a subject (up to 120 characters) and a description (up to 2000).")
    if Issue.query.filter(Issue.user_id == g.user.id, Issue.status != "closed").count() >= 5:
        return err("You already have 5 unresolved issues. Reply to one of those instead.", 429)
    issue = Issue(user_id=g.user.id, subject=subject)
    db.session.add(issue)
    db.session.flush()
    db.session.add(IssueMessage(issue_id=issue.id, author_id=g.user.id, body=body))
    db.session.commit()
    return jsonify(id=issue.id), 201

@bp.post("/admin/issues/<int:issue_id>/close")
@login_required(admin=True)
def close_issue(issue_id):
    issue = _find(issue_id, True)
    issue.status, issue.updated_at = "closed", now()
    db.session.commit()
    return jsonify(ok=True)
