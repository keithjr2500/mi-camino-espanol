"""Request validation for lessons, vocabulary and questions.

Each validate_* function takes the incoming JSON dict and returns a cleaned dict
that is safe to pass to the model. If anything is wrong it raises
ValidationError with a {field: message} dictionary, which the API turns into a
400 Bad Request response.

partial=True is used by PUT routes: only the fields that were sent are checked
and updated.
"""

from .config import (
    MAX_DATABASE_ID,
    MAX_SPEECH_TEXT_LENGTH,
    POLLY_ALLOWED_ENGINES,
    POLLY_ALLOWED_VOICES,
    POLLY_DEFAULT_VOICE,
)
from .models import GENDERS, LEVELS, QUESTION_TYPES


class ValidationError(Exception):
    def __init__(self, errors):
        super().__init__("Validation failed")
        self.errors = errors


def _text(data, field, errors, *, required, max_length, allow_blank=False):
    if field not in data:
        if required:
            errors[field] = f"{field} is required."
        return None
    value = data[field]
    if value is None and allow_blank:
        return None
    if not isinstance(value, str):
        errors[field] = f"{field} must be text."
        return None
    value = value.strip()
    if not value and not allow_blank:
        errors[field] = f"{field} cannot be blank."
    elif len(value) > max_length:
        errors[field] = f"{field} must be {max_length} characters or fewer."
    if allow_blank and not value:
        return None
    return value


def _integer(data, field, errors, *, required, minimum=None):
    if field not in data:
        if required:
            errors[field] = f"{field} is required."
        return None
    value = data[field]
    # bool is a subclass of int in Python, so reject it explicitly.
    if not isinstance(value, int) or isinstance(value, bool):
        errors[field] = f"{field} must be a whole number."
        return None
    if minimum is not None and value < minimum:
        errors[field] = f"{field} must be at least {minimum}."
    return value


def _choice(data, field, errors, choices, *, required, allow_null=False):
    if field not in data:
        if required:
            errors[field] = f"{field} is required."
        return None
    value = data[field]
    if value in (None, "") and allow_null:
        return None
    if value not in choices:
        errors[field] = f"{field} must be one of: {', '.join(choices)}."
    return value


def _clean(data, cleaned, partial):
    """Keep only fields that were actually sent when doing a partial update."""
    if partial:
        return {key: value for key, value in cleaned.items() if key in data}
    return cleaned


def validate_lesson(data, partial=False):
    errors = {}
    required = not partial
    cleaned = {
        "title": _text(data, "title", errors, required=required, max_length=120),
        "level": _choice(data, "level", errors, LEVELS, required=required),
        "description": _text(data, "description", errors, required=False, max_length=2000, allow_blank=True),
        "position": _integer(data, "position", errors, required=False, minimum=0),
    }
    if errors:
        raise ValidationError(errors)
    if cleaned["description"] is None:
        cleaned["description"] = ""
    if not partial and cleaned["position"] is None:
        cleaned["position"] = 0
    return _clean(data, cleaned, partial)


def validate_vocabulary(data, partial=False):
    errors = {}
    required = not partial
    cleaned = {
        "lesson_id": _integer(data, "lesson_id", errors, required=required, minimum=1),
        "spanish": _text(data, "spanish", errors, required=required, max_length=120),
        "english": _text(data, "english", errors, required=required, max_length=120),
        "gender": _choice(data, "gender", errors, GENDERS, required=False, allow_null=True),
        "example": _text(data, "example", errors, required=False, max_length=500, allow_blank=True),
    }
    if errors:
        raise ValidationError(errors)
    return _clean(data, cleaned, partial)


def validate_question(data, partial=False):
    errors = {}
    required = not partial
    cleaned = {
        "lesson_id": _integer(data, "lesson_id", errors, required=required, minimum=1),
        "question_type": _choice(data, "question_type", errors, QUESTION_TYPES, required=required),
        "prompt": _text(data, "prompt", errors, required=required, max_length=1000),
        "correct_answer": _text(data, "correct_answer", errors, required=required, max_length=255),
        "explanation_en": _text(data, "explanation_en", errors, required=required, max_length=2000),
        "explanation_es": _text(data, "explanation_es", errors, required=required, max_length=2000),
    }

    if "accepted_answers" in data:
        answers = data["accepted_answers"]
        if not isinstance(answers, list) or not all(isinstance(a, str) for a in answers):
            errors["accepted_answers"] = "accepted_answers must be a list of text values."
        elif any(len(a.strip()) > 255 for a in answers):
            errors["accepted_answers"] = "Each accepted answer must be 255 characters or fewer."
        else:
            cleaned["accepted_answers"] = [a.strip() for a in answers if a.strip()]
    elif not partial:
        cleaned["accepted_answers"] = []

    if errors:
        raise ValidationError(errors)
    return _clean(data, cleaned, partial)


GENERATE_FIELDS = ("text", "vocabularyId", "voiceId", "engine")


def validate_generate_request(data):
    """Check a POST /api/generate body before anything touches AWS.

    Exactly one of "text" (the Day 3 challenge contract) or "vocabularyId"
    (pronounce a stored word) must be sent. "voiceId" and "engine" are optional
    but, when sent, must be on the allowlists in config.py. Unknown fields are
    rejected so a typo cannot silently fall back to a default.

    Returns {"text": str | None, "vocabulary_id": int | None, "voice_id": str}.
    """
    errors = {}

    for field in data:
        if field not in GENERATE_FIELDS:
            errors[field] = "Unknown field."

    has_text = "text" in data
    has_id = "vocabularyId" in data
    text = None
    vocabulary_id = None

    if has_text and has_id:
        errors["text"] = "Send either text or vocabularyId, not both."
    elif not has_text and not has_id:
        errors["text"] = "Send text or vocabularyId."
    elif has_text:
        value = data["text"]
        if not isinstance(value, str):
            errors["text"] = "Must be text."
        else:
            text = value.strip()
            if not text:
                errors["text"] = "Must not be empty."
            elif len(text) > MAX_SPEECH_TEXT_LENGTH:
                errors["text"] = f"Must be {MAX_SPEECH_TEXT_LENGTH} characters or fewer."
    else:
        value = data["vocabularyId"]
        # bool is a subclass of int in Python, so True would otherwise pass as 1.
        if isinstance(value, bool) or not isinstance(value, int) or not 1 <= value <= MAX_DATABASE_ID:
            errors["vocabularyId"] = "Must be a whole number of 1 or more."
        else:
            vocabulary_id = value

    voice_id = data.get("voiceId", POLLY_DEFAULT_VOICE)
    if not isinstance(voice_id, str) or voice_id not in POLLY_ALLOWED_VOICES:
        errors["voiceId"] = f"Must be one of: {', '.join(POLLY_ALLOWED_VOICES)}."

    if "engine" in data and (
        not isinstance(data["engine"], str) or data["engine"] not in POLLY_ALLOWED_ENGINES
    ):
        errors["engine"] = f"Must be one of: {', '.join(POLLY_ALLOWED_ENGINES)}."

    if errors:
        raise ValidationError(errors)
    return {"text": text, "vocabulary_id": vocabulary_id, "voice_id": voice_id}
