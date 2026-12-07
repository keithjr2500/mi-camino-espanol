"""Database tables, defined as SQLAlchemy models.

    lessons 1 ──< vocabulary
    lessons 1 ──< questions 1 ──< attempts
    audio_generations (standalone: pronunciation history, no foreign keys)

Deleting a lesson deletes its vocabulary and questions; deleting a question
deletes its attempts (ON DELETE CASCADE in the database).
"""

from datetime import datetime, timezone

from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

LEVELS = ("A1", "A2")
GENDERS = ("masculine", "feminine")
QUESTION_TYPES = ("translation", "grammar", "conjugation", "sentence_construction", "fill_in_blank")


def utc_now():
    return datetime.now(timezone.utc)


class Lesson(db.Model):
    __tablename__ = "lessons"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False, unique=True)
    level = db.Column(db.String(2), nullable=False, default="A1")
    description = db.Column(db.Text, nullable=False, default="")
    position = db.Column(db.Integer, nullable=False, default=0)  # display order
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    vocabulary = db.relationship(
        "Vocabulary", back_populates="lesson", cascade="all, delete-orphan"
    )
    questions = db.relationship(
        "Question", back_populates="lesson", cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "level": self.level,
            "description": self.description,
            "position": self.position,
            "vocabulary_count": len(self.vocabulary),
            "question_count": len(self.questions),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Vocabulary(db.Model):
    __tablename__ = "vocabulary"

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(
        db.Integer, db.ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False, index=True
    )
    spanish = db.Column(db.String(120), nullable=False)
    english = db.Column(db.String(120), nullable=False)
    gender = db.Column(db.String(10), nullable=True)  # "masculine", "feminine" or NULL
    example = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    lesson = db.relationship("Lesson", back_populates="vocabulary")

    def to_dict(self):
        return {
            "id": self.id,
            "lesson_id": self.lesson_id,
            "lesson_title": self.lesson.title if self.lesson else None,
            "spanish": self.spanish,
            "english": self.english,
            "gender": self.gender,
            "example": self.example,
        }


class Question(db.Model):
    __tablename__ = "questions"

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(
        db.Integer, db.ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question_type = db.Column(db.String(30), nullable=False)
    prompt = db.Column(db.Text, nullable=False)
    correct_answer = db.Column(db.String(255), nullable=False)
    # Extra answers that should also be marked correct, stored as a JSON list of strings.
    accepted_answers = db.Column(db.JSON, nullable=False, default=list)
    explanation_en = db.Column(db.Text, nullable=False)
    explanation_es = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    lesson = db.relationship("Lesson", back_populates="questions")
    attempts = db.relationship(
        "Attempt", back_populates="question", cascade="all, delete-orphan"
    )

    def to_dict(self, include_answers=True):
        data = {
            "id": self.id,
            "lesson_id": self.lesson_id,
            "lesson_title": self.lesson.title if self.lesson else None,
            "question_type": self.question_type,
            "prompt": self.prompt,
        }
        if include_answers:
            data.update(
                {
                    "correct_answer": self.correct_answer,
                    "accepted_answers": self.accepted_answers or [],
                    "explanation_en": self.explanation_en,
                    "explanation_es": self.explanation_es,
                }
            )
        return data


class Attempt(db.Model):
    __tablename__ = "attempts"

    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(
        db.Integer, db.ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    submitted_answer = db.Column(db.String(500), nullable=False)
    is_correct = db.Column(db.Boolean, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    question = db.relationship("Question", back_populates="attempts")

    def to_dict(self):
        question = self.question
        return {
            "id": self.id,
            "question_id": self.question_id,
            "submitted_answer": self.submitted_answer,
            "is_correct": self.is_correct,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "prompt": question.prompt,
            "question_type": question.question_type,
            "lesson_id": question.lesson_id,
            "lesson_title": question.lesson.title,
            "correct_answer": question.correct_answer,
            "explanation_en": question.explanation_en,
            "explanation_es": question.explanation_es,
        }


# Text longer than this is shortened in history responses (as in the Day 3 challenge).
HISTORY_TEXT_PREVIEW_LENGTH = 50


class AudioGeneration(db.Model):
    """One successful Amazon Polly synthesis.

    Only metadata is stored. The MP3 itself is never saved in the database,
    so the table grows by a few small rows, not by audio files.
    """

    __tablename__ = "audio_generations"

    id = db.Column(db.Integer, primary_key=True)
    text_content = db.Column(db.Text, nullable=False)
    voice_id = db.Column(db.String(50), nullable=False)
    audio_size = db.Column(db.Integer, nullable=False)  # bytes of MP3 returned
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    def to_dict(self):
        text = self.text_content
        if len(text) > HISTORY_TEXT_PREVIEW_LENGTH:
            text = text[:HISTORY_TEXT_PREVIEW_LENGTH] + "..."
        return {
            "id": self.id,
            "text": text,
            "voiceId": self.voice_id,
            "size": self.audio_size,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
