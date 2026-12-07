"""Mi Camino Español application factory.

create_app() builds the Flask app, connects the database and registers
two separate blueprints:

* pages  -> HTML pages for the browser   (/, /lessons, /practice, ...)
* api    -> JSON endpoints for JavaScript (/api/lessons, /api/attempts, ...)
"""

from flask import Flask, jsonify, render_template, request
from flask_cors import CORS

from .config import Config, check_database_url
from .models import db


def create_app(config_overrides=None):
    app = Flask(__name__)
    # Send ñ, á and ¿ as UTF-8 characters, not \u escapes. Flask 3 ignores the
    # old JSON_AS_ASCII setting; its JSON provider reads this attribute instead.
    app.json.ensure_ascii = False
    app.config.from_object(Config)
    if config_overrides:
        app.config.update(config_overrides)

    check_database_url(
        app.config["SQLALCHEMY_DATABASE_URI"],
        allow_test_database=app.config.get("TESTING", False),
    )
    db.init_app(app)
    init_cors(app)

    from .api import api_bp
    from .pages import pages_bp

    app.register_blueprint(pages_bp)
    app.register_blueprint(api_bp, url_prefix="/api")

    @app.errorhandler(404)
    def not_found(error):
        # JavaScript callers get JSON; people in a browser get a friendly page.
        if request.path.startswith("/api/"):
            return jsonify({"error": "Resource not found."}), 404
        return render_template("404.html"), 404

    @app.errorhandler(405)
    def method_not_allowed(error):
        if request.path.startswith("/api/"):
            return jsonify({"error": f"Method {request.method} is not allowed on this endpoint."}), 405
        return error

    return app


def init_cors(app):
    """Let the approved local React origins call /api/* only (Decision C).

    Runs after the database guard, so an unsafe configuration still fails
    before anything else is set up. Every value comes from app.config.
    """
    CORS(
        app,
        resources={
            app.config["CORS_RESOURCES"]: {
                "origins": app.config["CORS_ORIGINS"],
                "methods": app.config["CORS_METHODS"],
                "allow_headers": app.config["CORS_ALLOW_HEADERS"],
                "supports_credentials": app.config["CORS_SUPPORTS_CREDENTIALS"],
                "send_wildcard": app.config["CORS_SEND_WILDCARD"],
                "always_send": app.config["CORS_ALWAYS_SEND"],
            }
        },
    )
