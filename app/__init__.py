"""Mi Camino Español application factory.

create_app() builds the Flask app, connects the database and registers
two separate blueprints:

* pages  -> HTML pages for the browser   (/, /lessons, /practice, ...)
* api    -> JSON endpoints for JavaScript (/api/lessons, /api/attempts, ...)
"""

from flask import Flask, jsonify, render_template, request

from .config import Config, check_database_url
from .models import db


def create_app(config_overrides=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if config_overrides:
        app.config.update(config_overrides)

    check_database_url(
        app.config["SQLALCHEMY_DATABASE_URI"],
        allow_test_database=app.config.get("TESTING", False),
    )
    db.init_app(app)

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
