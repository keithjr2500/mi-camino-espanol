"""JSON API routes. Everything here is mounted under /api.

The browser's JavaScript calls these endpoints with fetch(). Each route:
1. reads and validates the JSON request body,
2. talks to PostgreSQL through SQLAlchemy models,
3. returns JSON plus an appropriate HTTP status code.
"""

import base64
import random
from datetime import date

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import func
from sqlalchemy import text as sql_text
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge

from . import speech
from .config import (
    DAILY_TEST_SIZE,
    HISTORY_LIMIT,
    MAX_GENERATE_BODY_BYTES,
    MAX_SPEECH_TEXT_LENGTH,
    POLLY_AUDIO_CONTENT_TYPE,
    TARGET_ACCURACY,
)
from .grading import check_answer
from .models import (
    GENDERS,
    LEVELS,
    QUESTION_TYPES,
    Attempt,
    AudioGeneration,
    Lesson,
    Question,
    Vocabulary,
    db,
)
from .validation import (
    ValidationError,
    validate_generate_request,
    validate_lesson,
    validate_question,
    validate_vocabulary,
)

api_bp = Blueprint("api", __name__)


# ---------------------------------------------------------------------------
# Error handling shared by every API route
# ---------------------------------------------------------------------------

@api_bp.errorhandler(ValidationError)
def handle_validation_error(error):
    return jsonify({"error": "Validation failed.", "details": error.errors}), 400


@api_bp.errorhandler(IntegrityError)
def handle_integrity_error(error):
    db.session.rollback()
    return jsonify({"error": "That record conflicts with existing data (for example, a duplicate title)."}), 409


@api_bp.errorhandler(OperationalError)
def handle_operational_error(error):
    db.session.rollback()
    return jsonify({"error": "The database is unavailable. Check that PostgreSQL is running."}), 503


@api_bp.errorhandler(SQLAlchemyError)
def handle_database_error(error):
    db.session.rollback()
    return jsonify({"error": "A database error occurred. Have you run seed.py to create the tables?"}), 500


@api_bp.errorhandler(RequestEntityTooLarge)
def handle_body_too_large(error):
    return jsonify({"error": "The request body is too large."}), 413


UNEXPECTED_ERROR_MESSAGE = "An unexpected server error occurred."


@api_bp.errorhandler(Exception)
def handle_unexpected_error(error):
    """Last resort for API routes: a fixed JSON 500 instead of an HTML page.

    Flask picks the most specific handler first, so the handlers above (and
    the app-level 404/405 handlers) still win. Scope: only errors raised while
    an /api route runs. URLs that match no route never reach this blueprint;
    their 404/405 come from the app-level handlers in app/__init__.py.
    Only the exception's class name is logged: its message or a traceback
    could contain SQL parameters, database URLs or other private values.
    """
    if isinstance(error, HTTPException):
        return error  # keep the original status code and response
    try:
        db.session.rollback()
    except Exception as rollback_error:
        current_app.logger.error(
            "Rollback after an unexpected API error failed: %s", type(rollback_error).__name__
        )
    current_app.logger.error(
        "Unexpected API error in %s %s: %s",
        request.method,
        request.endpoint,
        type(error).__name__,
    )
    return jsonify({"error": UNEXPECTED_ERROR_MESSAGE}), 500


def get_json_body():
    """Return the request body as a dict, or raise a ValidationError."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ValidationError({"body": "Request body must be a JSON object."})
    return data


def get_or_404(model, record_id):
    record = db.session.get(model, record_id)
    if record is None:
        return None, (jsonify({"error": f"{model.__name__} {record_id} was not found."}), 404)
    return record, None


def optional_int_arg(name):
    """Read an optional integer query parameter such as ?lesson_id=3."""
    value = request.args.get(name)
    if value is None or value == "":
        return None
    try:
        return int(value)
    except ValueError:
        raise ValidationError({name: "Must be a whole number."})


# ---------------------------------------------------------------------------
# Health check (used by Docker Compose)
# ---------------------------------------------------------------------------

@api_bp.get("/health")
def health():
    """200 when Flask can run a trivial query; 503 (shared handler) if the database is down.

    It reveals nothing about the configuration: no versions, hosts or names.
    """
    db.session.execute(sql_text("SELECT 1"))
    return jsonify({"status": "ok"})


# ---------------------------------------------------------------------------
# Metadata used by the frontend forms
# ---------------------------------------------------------------------------

@api_bp.get("/options")
def get_options():
    return jsonify({"levels": LEVELS, "genders": GENDERS, "question_types": QUESTION_TYPES})


# ---------------------------------------------------------------------------
# Lessons
# ---------------------------------------------------------------------------

@api_bp.get("/lessons")
def list_lessons():
    lessons = Lesson.query.order_by(Lesson.position, Lesson.id).all()
    return jsonify([lesson.to_dict() for lesson in lessons])


@api_bp.post("/lessons")
def create_lesson():
    data = validate_lesson(get_json_body())
    lesson = Lesson(**data)
    db.session.add(lesson)
    db.session.commit()
    return jsonify(lesson.to_dict()), 201


@api_bp.get("/lessons/<int:lesson_id>")
def get_lesson(lesson_id):
    lesson, error = get_or_404(Lesson, lesson_id)
    if error:
        return error
    return jsonify(lesson.to_dict())


@api_bp.put("/lessons/<int:lesson_id>")
def update_lesson(lesson_id):
    lesson, error = get_or_404(Lesson, lesson_id)
    if error:
        return error
    data = validate_lesson(get_json_body(), partial=True)
    for field, value in data.items():
        setattr(lesson, field, value)
    db.session.commit()
    return jsonify(lesson.to_dict())


@api_bp.delete("/lessons/<int:lesson_id>")
def delete_lesson(lesson_id):
    lesson, error = get_or_404(Lesson, lesson_id)
    if error:
        return error
    db.session.delete(lesson)
    db.session.commit()
    return jsonify({"message": f"Lesson {lesson_id} deleted."})


# ---------------------------------------------------------------------------
# Vocabulary
# ---------------------------------------------------------------------------

def ensure_lesson_exists(lesson_id):
    if lesson_id is not None and db.session.get(Lesson, lesson_id) is None:
        raise ValidationError({"lesson_id": f"Lesson {lesson_id} does not exist."})


@api_bp.get("/vocabulary")
def list_vocabulary():
    query = Vocabulary.query
    lesson_id = optional_int_arg("lesson_id")
    if lesson_id is not None:
        query = query.filter_by(lesson_id=lesson_id)
    words = query.order_by(Vocabulary.lesson_id, Vocabulary.id).all()
    return jsonify([word.to_dict() for word in words])


@api_bp.post("/vocabulary")
def create_vocabulary():
    data = validate_vocabulary(get_json_body())
    ensure_lesson_exists(data["lesson_id"])
    word = Vocabulary(**data)
    db.session.add(word)
    db.session.commit()
    return jsonify(word.to_dict()), 201


@api_bp.get("/vocabulary/<int:word_id>")
def get_vocabulary(word_id):
    word, error = get_or_404(Vocabulary, word_id)
    if error:
        return error
    return jsonify(word.to_dict())


@api_bp.put("/vocabulary/<int:word_id>")
def update_vocabulary(word_id):
    word, error = get_or_404(Vocabulary, word_id)
    if error:
        return error
    data = validate_vocabulary(get_json_body(), partial=True)
    ensure_lesson_exists(data.get("lesson_id"))
    for field, value in data.items():
        setattr(word, field, value)
    db.session.commit()
    return jsonify(word.to_dict())


@api_bp.delete("/vocabulary/<int:word_id>")
def delete_vocabulary(word_id):
    word, error = get_or_404(Vocabulary, word_id)
    if error:
        return error
    db.session.delete(word)
    db.session.commit()
    return jsonify({"message": f"Vocabulary {word_id} deleted."})


# ---------------------------------------------------------------------------
# Questions (management view: answers ARE included here)
# ---------------------------------------------------------------------------

@api_bp.get("/questions")
def list_questions():
    query = Question.query
    lesson_id = optional_int_arg("lesson_id")
    if lesson_id is not None:
        query = query.filter_by(lesson_id=lesson_id)
    questions = query.order_by(Question.lesson_id, Question.id).all()
    return jsonify([question.to_dict() for question in questions])


@api_bp.post("/questions")
def create_question():
    data = validate_question(get_json_body())
    ensure_lesson_exists(data["lesson_id"])
    question = Question(**data)
    db.session.add(question)
    db.session.commit()
    return jsonify(question.to_dict()), 201


@api_bp.get("/questions/<int:question_id>")
def get_question(question_id):
    question, error = get_or_404(Question, question_id)
    if error:
        return error
    return jsonify(question.to_dict())


@api_bp.put("/questions/<int:question_id>")
def update_question(question_id):
    question, error = get_or_404(Question, question_id)
    if error:
        return error
    data = validate_question(get_json_body(), partial=True)
    ensure_lesson_exists(data.get("lesson_id"))
    for field, value in data.items():
        setattr(question, field, value)
    db.session.commit()
    return jsonify(question.to_dict())


@api_bp.delete("/questions/<int:question_id>")
def delete_question(question_id):
    question, error = get_or_404(Question, question_id)
    if error:
        return error
    db.session.delete(question)
    db.session.commit()
    return jsonify({"message": f"Question {question_id} deleted."})


# ---------------------------------------------------------------------------
# Daily practice test (answers are NOT included)
# ---------------------------------------------------------------------------

def pick_balanced_questions(questions, count, rng):
    """Pick `count` questions, rotating through lessons so topics stay balanced.

    Questions are grouped by lesson and shuffled; then we take one question from
    each lesson in turn until we have enough.
    """
    by_lesson = {}
    for question in questions:
        by_lesson.setdefault(question.lesson_id, []).append(question)

    groups = list(by_lesson.values())
    for group in groups:
        rng.shuffle(group)
    rng.shuffle(groups)

    picked = []
    while len(picked) < count and any(groups):
        for group in groups:
            if group and len(picked) < count:
                picked.append(group.pop())
    return picked


@api_bp.get("/tests/daily")
def daily_test():
    """Return 10 balanced questions.

    By default the same set is returned all day (the random generator is seeded
    with today's date). Add ?new=true to get a fresh random set.
    """
    lesson_id = optional_int_arg("lesson_id")
    query = Question.query
    if lesson_id is not None:
        query = query.filter_by(lesson_id=lesson_id)
    questions = query.order_by(Question.id).all()

    if request.args.get("new") == "true":
        rng = random.Random()
    else:
        rng = random.Random(date.today().isoformat())

    picked = pick_balanced_questions(questions, DAILY_TEST_SIZE, rng)
    return jsonify(
        {
            "date": date.today().isoformat(),
            "count": len(picked),
            "questions": [question.to_dict(include_answers=False) for question in picked],
        }
    )


# ---------------------------------------------------------------------------
# Attempts
# ---------------------------------------------------------------------------

@api_bp.post("/attempts")
def create_attempt():
    data = get_json_body()
    errors = {}

    question_id = data.get("question_id")
    if not isinstance(question_id, int) or isinstance(question_id, bool):
        errors["question_id"] = "question_id is required and must be a whole number."

    answer = data.get("answer")
    if not isinstance(answer, str) or not answer.strip():
        errors["answer"] = "answer is required and must be a non-empty string."
    elif len(answer) > 500:
        errors["answer"] = "answer must be 500 characters or fewer."

    if errors:
        raise ValidationError(errors)

    question, error = get_or_404(Question, question_id)
    if error:
        return error

    result = check_answer(answer, question.correct_answer, question.accepted_answers)
    attempt = Attempt(question_id=question.id, submitted_answer=answer.strip(), is_correct=result["is_correct"])
    db.session.add(attempt)
    db.session.commit()

    response = attempt.to_dict()
    response["accent_note"] = result["accent_note"]
    return jsonify(response), 201


@api_bp.get("/attempts")
def list_attempts():
    """Practice history. Use ?status=incorrect for missed answers only."""
    status = request.args.get("status", "all")
    if status not in ("all", "correct", "incorrect"):
        raise ValidationError({"status": "Must be one of: all, correct, incorrect."})

    limit_arg = optional_int_arg("limit")
    limit = 100 if limit_arg is None else limit_arg
    if not 1 <= limit <= 500:
        raise ValidationError({"limit": "Must be between 1 and 500."})

    query = Attempt.query
    if status == "correct":
        query = query.filter_by(is_correct=True)
    elif status == "incorrect":
        query = query.filter_by(is_correct=False)

    attempts = query.order_by(Attempt.created_at.desc(), Attempt.id.desc()).limit(limit).all()
    return jsonify([attempt.to_dict() for attempt in attempts])


# ---------------------------------------------------------------------------
# Progress (calculated from saved attempts every time it is requested)
# ---------------------------------------------------------------------------

@api_bp.get("/progress")
def get_progress():
    # One query: count total and correct attempts per lesson.
    correct_sum = func.sum(db.case((Attempt.is_correct.is_(True), 1), else_=0))
    rows = (
        db.session.query(Question.lesson_id, func.count(Attempt.id), correct_sum)
        .join(Attempt, Attempt.question_id == Question.id)
        .group_by(Question.lesson_id)
        .all()
    )
    totals = {lesson_id: (total, int(correct or 0)) for lesson_id, total, correct in rows}

    lessons_progress = []
    for lesson in Lesson.query.order_by(Lesson.position, Lesson.id).all():
        total, correct = totals.get(lesson.id, (0, 0))
        accuracy = round(correct / total * 100, 1) if total else None
        lessons_progress.append(
            {
                "lesson_id": lesson.id,
                "title": lesson.title,
                "level": lesson.level,
                "attempts": total,
                "correct": correct,
                "accuracy": accuracy,
                "meets_target": accuracy is not None and accuracy >= TARGET_ACCURACY,
            }
        )

    all_attempts = sum(item["attempts"] for item in lessons_progress)
    all_correct = sum(item["correct"] for item in lessons_progress)
    overall = round(all_correct / all_attempts * 100, 1) if all_attempts else None

    return jsonify(
        {
            "target": TARGET_ACCURACY,
            "overall": {
                "attempts": all_attempts,
                "correct": all_correct,
                "accuracy": overall,
                "meets_target": overall is not None and overall >= TARGET_ACCURACY,
            },
            "lessons": lessons_progress,
        }
    )


# ---------------------------------------------------------------------------
# Pronunciation (Amazon Polly) and generation history
# ---------------------------------------------------------------------------
# Contract follows the Week 3 Day 3 "Full-Stack Voice Generator" challenge.
# CORS limits which browser pages may read these responses; it is not
# authentication and it does not limit cost. Anything that can reach Flask
# (for example a local script) can still call POST /api/generate.

@api_bp.post("/generate")
def generate_speech():
    # Applies to this route only; the rest of the API keeps Flask's default.
    request.max_content_length = MAX_GENERATE_BODY_BYTES
    payload = validate_generate_request(get_json_body())
    voice_id = payload["voice_id"]

    text = payload["text"]
    if payload["vocabulary_id"] is not None:
        # Read-only lookup of an existing word; vocabulary is never modified here.
        word = db.session.get(Vocabulary, payload["vocabulary_id"])
        if word is None:
            return jsonify({"error": f"Vocabulary {payload['vocabulary_id']} was not found."}), 404
        text = word.spanish.strip()
        if not text or len(text) > MAX_SPEECH_TEXT_LENGTH:
            raise ValidationError({"vocabularyId": "The stored Spanish word cannot be pronounced."})

    # Everything above is validated before the AWS client is created or called.
    try:
        audio = speech.synthesize_speech(text, voice_id)
    except speech.SpeechError as error:
        return jsonify({"error": error.public_message}), error.status

    # History is saved only after Polly succeeded. If this commit fails, the
    # shared database error handlers roll the session back and return an
    # error; Polly has already charged for the synthesis in that case.
    generation = AudioGeneration(text_content=text, voice_id=voice_id, audio_size=len(audio))
    db.session.add(generation)
    db.session.commit()

    return jsonify(
        {
            "id": generation.id,
            "audioData": base64.b64encode(audio).decode("ascii"),
            "size": len(audio),
            "contentType": POLLY_AUDIO_CONTENT_TYPE,
            "voiceId": voice_id,
        }
    )


@api_bp.get("/history")
def list_generation_history():
    # Newest first; id breaks ties when two records share a timestamp.
    generations = (
        AudioGeneration.query.order_by(AudioGeneration.created_at.desc(), AudioGeneration.id.desc())
        .limit(HISTORY_LIMIT)
        .all()
    )
    return jsonify([generation.to_dict() for generation in generations])


@api_bp.get("/stats")
def get_generation_stats():
    total = db.session.query(func.count(AudioGeneration.id)).scalar()
    uses = func.count(AudioGeneration.id)
    most_used = (
        db.session.query(AudioGeneration.voice_id, uses)
        .group_by(AudioGeneration.voice_id)
        .order_by(uses.desc(), AudioGeneration.voice_id)  # name breaks ties
        .first()
    )
    return jsonify(
        {
            "totalGenerations": total,
            "mostUsedVoice": most_used[0] if most_used else None,
        }
    )
