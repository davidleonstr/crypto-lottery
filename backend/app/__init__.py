import click
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from .config import Config
from .extensions import db, jwt

def create_app():
    if not Config.SQLALCHEMY_DATABASE_URI:
        raise RuntimeError("DATABASE_URL is not set. Copy .env.example to .env and fill it in.")
    app = Flask(__name__)
    app.config.from_object(Config)
    Config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    db.init_app(app)
    jwt.init_app(app)
    CORS(app, origins=[Config.FRONTEND_URL])

    from .routes import admin, auth, me, shop, support
    for mod in (auth, me, shop, admin, support):
        app.register_blueprint(mod.bp)

    @app.errorhandler(HTTPException)
    def http_error(e):
        msg = "The file is too large (max 3 MB)." if e.code == 413 else e.description
        return jsonify(error=msg), e.code

    @jwt.unauthorized_loader
    @jwt.invalid_token_loader
    def _unauth(reason):
        return jsonify(error="Please sign in to continue."), 401

    @jwt.expired_token_loader
    def _expired(h, p):
        return jsonify(error="Your session has expired. Please sign in again."), 401

    _register_cli(app)
    return app

def _register_cli(app):
    from .models import User

    @app.cli.command("init-db")
    def init_db():
        """Create all database tables."""
        db.create_all()
        click.echo("Database tables created.")

    @app.cli.command("create-admin")
    @click.option("--email", prompt=True)
    @click.option("--password", prompt=True, hide_input=True, confirmation_prompt=True)
    def create_admin(email, password):
        """Create the first administrator (further admins are created from the dashboard)."""
        from werkzeug.security import generate_password_hash
        email = email.strip().lower()
        if len(password) < 8:
            raise click.ClickException("Password must be at least 8 characters.")
        user = User.query.filter_by(email=email).first()
        if user:
            user.role, user.is_verified, user.is_active = "admin", True, True
            user.password_hash = generate_password_hash(password)
        else:
            db.session.add(User(email=email, password_hash=generate_password_hash(password),
                                role="admin", is_verified=True))
        db.session.commit()
        click.echo(f"Administrator {email} is ready.")