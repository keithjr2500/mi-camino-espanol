"""HTML page routes.

These routes only return templates. They do NOT query the database: each page
loads its data in the browser by calling the JSON API (see app/static/js/).
Keeping pages and API separate means a future React frontend can reuse the API
without any backend changes.
"""

from flask import Blueprint, render_template

pages_bp = Blueprint("pages", __name__)


@pages_bp.get("/")
def dashboard():
    return render_template("dashboard.html", active="dashboard")


@pages_bp.get("/lessons")
def lessons():
    return render_template("lessons.html", active="lessons")


@pages_bp.get("/flashcards")
def flashcards():
    return render_template("flashcards.html", active="flashcards")


@pages_bp.get("/practice")
def practice():
    return render_template("practice.html", active="practice")


@pages_bp.get("/review")
def review():
    return render_template("review.html", active="review")


@pages_bp.get("/progress")
def progress():
    return render_template("progress.html", active="progress")


@pages_bp.get("/manage")
def manage():
    return render_template("manage.html", active="manage")
