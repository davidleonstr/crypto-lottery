import logging
import smtplib
import ssl
import threading
from email.message import EmailMessage
from html import escape

from ..config import Config
from ..extensions import db

log = logging.getLogger(__name__)

def text_to_html(text):
    return escape(text).replace("\n", "<br>")

def wrap_html(title, inner_html):
    return f"""<div style="background:#f8f9fa;padding:24px;font-family:Roboto,Arial,sans-serif;color:#202124">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #dadce0;border-collapse:collapse">
<tr><td style="padding:20px 28px;border-bottom:1px solid #dadce0;font-size:18px;color:#1a73e8">{escape(Config.MAIL_FROM_NAME)}</td></tr>
<tr><td style="padding:28px;font-size:14px;line-height:22px">
<h1 style="font-size:20px;font-weight:400;margin:0 0 16px">{escape(title)}</h1>{inner_html}</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #dadce0;font-size:12px;color:#5f6368">This message was sent automatically. Please do not reply.</td></tr>
</table></div>"""

def _build(to, subject, text, html):
    msg = EmailMessage()
    msg["From"] = f"{Config.MAIL_FROM_NAME} <{Config.GMAIL_ADDRESS}>"
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(text)
    if html:
        msg.add_alternative(html, subtype="html")
    return msg

def _connect():
    s = smtplib.SMTP("smtp.gmail.com", 587, timeout=30)
    s.starttls(context=ssl.create_default_context())
    s.login(Config.GMAIL_ADDRESS, Config.GMAIL_APP_PASSWORD)
    return s

def send_mail(to, subject, text, html=None):
    """Synchronous send. Raises on failure."""
    with _connect() as s:
        s.send_message(_build(to, subject, text, html))

def send_async(app, to, subject, text, html=None):
    def run():
        try:
            send_mail(to, subject, text, html)
        except Exception:
            with app.app_context():
                log.exception("Email to %s failed", to)
    threading.Thread(target=run, daemon=True).start()

def send_bulk(app, recipients, subject, text, html, log_id):
    """Each recipient receives an individual message (no shared To/Cc)."""
    def run():
        ok = bad = 0
        smtp = None
        for to in recipients:
            try:
                if smtp is None:
                    smtp = _connect()
                smtp.send_message(_build(to, subject, text, html))
                ok += 1
            except Exception:
                bad += 1
                smtp = None
        if smtp:
            try:
                smtp.quit()
            except Exception:
                pass
        with app.app_context():
            from ..models import EmailLog
            row = db.session.get(EmailLog, log_id)
            row.delivered, row.failed = ok, bad
            db.session.commit()
    threading.Thread(target=run, daemon=True).start()
