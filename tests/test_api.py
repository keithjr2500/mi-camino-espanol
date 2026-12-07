import unittest
from unittest.mock import patch

from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError
from werkzeug.exceptions import BadRequest, Forbidden, MethodNotAllowed, NotFound

from app import create_app, speech
from app.api import UNEXPECTED_ERROR_MESSAGE
from app.models import Attempt, AudioGeneration, Lesson, Question, Vocabulary, db
from seed import seed_database


class ApiTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app(
            {
                "TESTING": True,
                "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
                "SECRET_KEY": "test-secret",
            }
        )
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def add_lesson(self, title="Greetings", level="A1", position=1):
        with self.app.app_context():
            lesson = Lesson(title=title, level=level, description=f"{title} description", position=position)
            db.session.add(lesson)
            db.session.commit()
            return lesson.id

    def add_question(self, lesson_id, prompt="What does hola mean?", answer="hello", **extra):
        with self.app.app_context():
            question = Question(
                lesson_id=lesson_id,
                question_type=extra.pop("question_type", "translation"),
                prompt=prompt,
                correct_answer=answer,
                accepted_answers=extra.pop("accepted_answers", []),
                explanation_en=extra.pop("explanation_en", "Hello means hola."),
                explanation_es=extra.pop("explanation_es", "Hola significa hello."),
            )
            db.session.add(question)
            db.session.commit()
            return question.id

    def test_lesson_crud_and_partial_update(self):
        created = self.client.post(
            "/api/lessons",
            json={"title": "Numbers", "level": "A1", "description": "Count", "position": 2},
        )
        self.assertEqual(created.status_code, 201)
        lesson_id = created.get_json()["id"]

        listed = self.client.get("/api/lessons")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual([item["title"] for item in listed.get_json()], ["Numbers"])

        updated = self.client.put(f"/api/lessons/{lesson_id}", json={"position": 7})
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["position"], 7)
        self.assertEqual(updated.get_json()["title"], "Numbers")

        deleted = self.client.delete(f"/api/lessons/{lesson_id}")
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(self.client.get(f"/api/lessons/{lesson_id}").status_code, 404)

    def test_lesson_validation_duplicate_and_missing(self):
        payload = {"title": "Numbers", "level": "A1", "description": "Count"}
        self.assertEqual(self.client.post("/api/lessons", json=payload).status_code, 201)

        duplicate = self.client.post("/api/lessons", json=payload)
        self.assertEqual(duplicate.status_code, 409)

        invalid = self.client.post(
            "/api/lessons",
            json={"title": "", "level": "B1", "position": -1},
        )
        self.assertEqual(invalid.status_code, 400)
        details = invalid.get_json()["details"]
        self.assertIn("title", details)
        self.assertIn("level", details)
        self.assertIn("position", details)

        invalid_json = self.client.post("/api/lessons", data="[]", content_type="application/json")
        self.assertEqual(invalid_json.status_code, 400)
        self.assertEqual(self.client.get("/api/lessons/99999").status_code, 404)

    def test_vocabulary_crud_filter_and_validation(self):
        lesson_id = self.add_lesson()
        created = self.client.post(
            "/api/vocabulary",
            json={
                "lesson_id": lesson_id,
                "spanish": "hola",
                "english": "hello",
                "gender": None,
                "example": "Hola, amigo.",
            },
        )
        self.assertEqual(created.status_code, 201)
        word_id = created.get_json()["id"]

        filtered = self.client.get(f"/api/vocabulary?lesson_id={lesson_id}")
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(len(filtered.get_json()), 1)

        updated = self.client.put(f"/api/vocabulary/{word_id}", json={"english": "hi"})
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["english"], "hi")

        invalid = self.client.post(
            "/api/vocabulary",
            json={"lesson_id": 99999, "spanish": "adios", "english": "goodbye", "gender": None},
        )
        self.assertEqual(invalid.status_code, 400)
        self.assertIn("lesson_id", invalid.get_json()["details"])

        invalid_gender = self.client.post(
            "/api/vocabulary",
            json={"lesson_id": lesson_id, "spanish": "adios", "english": "goodbye", "gender": "unknown"},
        )
        self.assertEqual(invalid_gender.status_code, 400)
        self.assertIn("gender", invalid_gender.get_json()["details"])

        self.assertEqual(self.client.delete(f"/api/vocabulary/{word_id}").status_code, 200)
        self.assertEqual(self.client.get(f"/api/vocabulary/{word_id}").status_code, 404)

    def test_question_crud_and_partial_update(self):
        lesson_id = self.add_lesson()
        created = self.client.post(
            "/api/questions",
            json={
                "lesson_id": lesson_id,
                "question_type": "translation",
                "prompt": "Translate hello",
                "correct_answer": "hola",
                "accepted_answers": ["buenos dias", "hey"],
                "explanation_en": "Hola means hello.",
                "explanation_es": "Hola significa hello.",
            },
        )
        self.assertEqual(created.status_code, 201)
        question_id = created.get_json()["id"]

        updated = self.client.put(
            f"/api/questions/{question_id}",
            json={"accepted_answers": ["hola"], "prompt": "Translate the greeting"},
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["accepted_answers"], ["hola"])

        invalid = self.client.post(
            "/api/questions",
            json={
                "lesson_id": lesson_id,
                "question_type": "unknown",
                "prompt": "",
                "correct_answer": "",
                "accepted_answers": ["x" * 256],
                "explanation_en": "",
                "explanation_es": "",
            },
        )
        self.assertEqual(invalid.status_code, 400)
        details = invalid.get_json()["details"]
        self.assertIn("question_type", details)
        self.assertIn("accepted_answers", details)

        self.assertEqual(self.client.delete(f"/api/questions/{question_id}").status_code, 200)

    def test_lesson_delete_cascades_vocabulary_questions_and_attempts(self):
        lesson_id = self.add_lesson()
        question_id = self.add_question(lesson_id)
        with self.app.app_context():
            db.session.add(Vocabulary(lesson_id=lesson_id, spanish="hola", english="hello"))
            db.session.commit()

        attempt = self.client.post(
            "/api/attempts",
            json={"question_id": question_id, "answer": "hello"},
        )
        self.assertEqual(attempt.status_code, 201)

        self.assertEqual(self.client.delete(f"/api/lessons/{lesson_id}").status_code, 200)
        with self.app.app_context():
            self.assertIsNone(db.session.get(Lesson, lesson_id))
            self.assertIsNone(db.session.get(Vocabulary, 1))
            self.assertIsNone(db.session.get(Question, question_id))
            self.assertEqual(Attempt.query.count(), 0)

    def test_daily_test_is_balanced_and_hides_answers(self):
        lesson_ids = [self.add_lesson(f"Lesson {number}", position=number) for number in range(1, 4)]
        for lesson_id in lesson_ids:
            for number in range(4):
                self.add_question(
                    lesson_id,
                    prompt=f"Question {number}",
                    answer=f"answer-{number}",
                )

        response = self.client.get("/api/tests/daily")
        self.assertEqual(response.status_code, 200)
        payload = response.get_json()
        self.assertEqual(payload["count"], 10)

        counts = {}
        for question in payload["questions"]:
            self.assertNotIn("correct_answer", question)
            self.assertNotIn("accepted_answers", question)
            counts[question["lesson_id"]] = counts.get(question["lesson_id"], 0) + 1
        self.assertEqual(sorted(counts.values()), [3, 3, 4])

        filtered = self.client.get(f"/api/tests/daily?lesson_id={lesson_ids[0]}").get_json()
        self.assertEqual(filtered["count"], 4)
        self.assertTrue(all(question["lesson_id"] == lesson_ids[0] for question in filtered["questions"]))

    def test_attempt_grading_history_review_and_progress(self):
        lesson_id = self.add_lesson()
        correct_id = self.add_question(
            lesson_id,
            prompt="Translate buenos dias",
            answer="good morning",
            accepted_answers=["morning"],
        )
        wrong_id = self.add_question(
            lesson_id,
            prompt="Translate hola",
            answer="hello",
        )

        correct = self.client.post("/api/attempts", json={"question_id": correct_id, "answer": "GOOD MORNING."})
        self.assertEqual(correct.status_code, 201)
        self.assertTrue(correct.get_json()["is_correct"])

        accepted = self.client.post("/api/attempts", json={"question_id": correct_id, "answer": "morning"})
        self.assertTrue(accepted.get_json()["is_correct"])

        wrong = self.client.post("/api/attempts", json={"question_id": wrong_id, "answer": "goodbye"})
        self.assertFalse(wrong.get_json()["is_correct"])

        invalid = self.client.post("/api/attempts", json={"question_id": wrong_id, "answer": " "})
        self.assertEqual(invalid.status_code, 400)

        missing_question = self.client.post("/api/attempts", json={"question_id": 99999, "answer": "hello"})
        self.assertEqual(missing_question.status_code, 404)

        history = self.client.get("/api/attempts?status=incorrect&limit=50").get_json()
        self.assertEqual(len(history), 1)
        self.assertFalse(history[0]["is_correct"])

        invalid_status = self.client.get("/api/attempts?status=maybe")
        self.assertEqual(invalid_status.status_code, 400)
        invalid_limit = self.client.get("/api/attempts?limit=0")
        self.assertEqual(invalid_limit.status_code, 400)

        progress = self.client.get("/api/progress").get_json()
        self.assertEqual(progress["overall"]["attempts"], 3)
        self.assertEqual(progress["overall"]["correct"], 2)
        self.assertEqual(progress["overall"]["accuracy"], 66.7)
        self.assertFalse(progress["overall"]["meets_target"])
        self.assertEqual(progress["lessons"][0]["attempts"], 3)

    def test_accent_matching_returns_reminder(self):
        lesson_id = self.add_lesson()
        question_id = self.add_question(lesson_id, prompt="Conjugate bebeis", answer="bebéis")
        response = self.client.post("/api/attempts", json={"question_id": question_id, "answer": "bebeis"})
        payload = response.get_json()
        self.assertTrue(payload["is_correct"])
        self.assertIn("bebéis", payload["accent_note"])

    def test_options_and_not_found_routes(self):
        options = self.client.get("/api/options").get_json()
        self.assertEqual(options["levels"], ["A1", "A2"])
        self.assertIn("translation", options["question_types"])

        api_missing = self.client.get("/api/does-not-exist")
        self.assertEqual(api_missing.status_code, 404)
        self.assertIn("error", api_missing.get_json())

        page_missing = self.client.get("/does-not-exist")
        self.assertEqual(page_missing.status_code, 404)
        self.assertIn("text/html", page_missing.content_type)

    def test_method_not_allowed_is_json_for_api(self):
        response = self.client.post("/api/lessons/1")
        self.assertEqual(response.status_code, 405)
        self.assertIn("error", response.get_json())

    def test_database_error_handlers(self):
        lesson_id = self.add_lesson()

        with patch("app.api.db.session.commit", side_effect=IntegrityError("duplicate", {}, Exception())):
            response = self.client.post(
                "/api/lessons",
                json={"title": "Duplicate", "level": "A1"},
            )
            self.assertEqual(response.status_code, 409)

        with patch("app.api.db.session.commit", side_effect=SQLAlchemyError("database broke")):
            response = self.client.post(
                "/api/lessons",
                json={"title": "Broken", "level": "A1"},
            )
            self.assertEqual(response.status_code, 500)

        with patch("app.api.db.session.get", side_effect=OperationalError("connection", {}, Exception())):
            response = self.client.get(f"/api/lessons/{lesson_id}")
            self.assertEqual(response.status_code, 503)

    # --- Unexpected (non-database, non-HTTP) errors in API routes ----------------

    # A made-up "sensitive" message: it must never reach a response or a log.
    SENSITIVE = "postgresql://student:hunter2@db/spanish_learning password=hunter2"

    def get_lessons_with_unexpected_error(self, **headers):
        """GET /api/lessons while Lesson.to_dict raises an unexpected error."""
        self.add_lesson()
        with patch("app.api.Lesson.to_dict", side_effect=RuntimeError(self.SENSITIVE)):
            return self.client.get("/api/lessons", headers=headers)

    def assert_fixed_json_500(self, response):
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.content_type, "application/json")
        self.assertEqual(response.get_json(), {"error": UNEXPECTED_ERROR_MESSAGE})
        self.assertNotIn("hunter2", response.get_data(as_text=True))

    def assert_logs_are_sanitized(self, logs):
        text = "\n".join(logs.output)
        self.assertNotIn("hunter2", text)
        self.assertNotIn("Traceback", text)
        self.assertTrue(all(record.exc_info is None for record in logs.records))

    def test_unexpected_error_returns_fixed_json_500_and_sanitized_log(self):
        # The root logger captures every logger, including Flask's own.
        with self.assertLogs(level="DEBUG") as logs:
            response = self.get_lessons_with_unexpected_error()
        self.assert_fixed_json_500(response)
        self.assert_logs_are_sanitized(logs)
        self.assertIn("Unexpected API error in GET api.list_lessons: RuntimeError", "\n".join(logs.output))

    def test_unexpected_error_rolls_back_the_session(self):
        with patch("app.api.db.session.rollback") as rollback, self.assertLogs(level="ERROR"):
            response = self.get_lessons_with_unexpected_error()
        self.assert_fixed_json_500(response)
        rollback.assert_called_once_with()

    def test_rollback_failure_is_handled_safely(self):
        failing_rollback = patch(
            "app.api.db.session.rollback", side_effect=RuntimeError("rollback " + self.SENSITIVE)
        )
        with failing_rollback as rollback, self.assertLogs(level="DEBUG") as logs:
            response = self.get_lessons_with_unexpected_error()
        rollback.assert_called_once_with()
        self.assert_fixed_json_500(response)
        self.assert_logs_are_sanitized(logs)
        self.assertIn("Rollback after an unexpected API error failed: RuntimeError", "\n".join(logs.output))

    def test_http_exceptions_keep_their_status_codes(self):
        cases = [
            (BadRequest(), 400),
            (Forbidden(), 403),
            (NotFound(), 404),
            (MethodNotAllowed(valid_methods=["GET"]), 405),
        ]
        for exception, status in cases:
            with self.subTest(status=status):
                with patch("app.api.get_json_body", side_effect=exception), patch(
                    "app.api.db.session.rollback"
                ) as rollback:
                    response = self.client.post("/api/lessons", json={})
                self.assertEqual(response.status_code, status)
                self.assertNotEqual(response.get_json(silent=True), {"error": UNEXPECTED_ERROR_MESSAGE})
                rollback.assert_not_called()

    def test_specific_handlers_still_win_over_the_unexpected_handler(self):
        invalid = self.client.post("/api/vocabulary", json={})
        self.assertEqual(invalid.status_code, 400)
        self.assertEqual(invalid.get_json()["error"], "Validation failed.")
        self.assertIn("spanish", invalid.get_json()["details"])

        missing = self.client.get("/api/vocabulary/999999")
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(missing.get_json(), {"error": "Vocabulary 999999 was not found."})

        too_large = self.client.post(
            "/api/generate", data="x" * 5000, content_type="application/json"
        )
        self.assertEqual(too_large.status_code, 413)
        self.assertEqual(too_large.get_json(), {"error": "The request body is too large."})

        with patch("app.api.db.session.commit", side_effect=SQLAlchemyError(self.SENSITIVE)):
            database = self.client.post("/api/lessons", json={"title": "Broken", "level": "A1"})
        self.assertEqual(database.status_code, 500)
        self.assertIn("seed.py", database.get_json()["error"])  # the database message, not the fixed one

        # Routing-level 404/405 never reach the blueprint: app-level JSON handlers answer.
        self.assertEqual(self.client.get("/api/does-not-exist").get_json(), {"error": "Resource not found."})
        self.assertEqual(self.client.post("/api/lessons/1").status_code, 405)

    def test_unexpected_error_keeps_restricted_cors_headers(self):
        self.add_lesson()
        with patch("app.api.Lesson.to_dict", side_effect=RuntimeError(self.SENSITIVE)), self.assertLogs(
            level="ERROR"
        ):
            approved = self.client.get("/api/lessons", headers={"Origin": "http://127.0.0.1:5173"})
            other = self.client.get("/api/lessons", headers={"Origin": "http://evil.example"})
        self.assert_fixed_json_500(approved)
        self.assertEqual(approved.headers.get("Access-Control-Allow-Origin"), "http://127.0.0.1:5173")
        self.assert_fixed_json_500(other)
        self.assertNotIn("Access-Control-Allow-Origin", other.headers)

    def test_unexpected_error_in_generate_creates_no_aws_client(self):
        with patch("app.speech.boto3.client") as boto_client, patch(
            "app.api.speech.synthesize_speech", side_effect=RuntimeError(self.SENSITIVE)
        ), self.assertLogs(level="ERROR"):
            response = self.client.post("/api/generate", json={"text": "hola"})
        self.assert_fixed_json_500(response)
        boto_client.assert_not_called()
        self.assertIsNone(speech._client)
        with self.app.app_context():
            self.assertEqual(AudioGeneration.query.count(), 0)

    def test_html_page_errors_are_not_handled_by_the_api_blueprint(self):
        # Outside /api nothing changed: in testing the error still propagates.
        with patch("app.pages.render_template", side_effect=RuntimeError("page failure")):
            with self.assertRaises(RuntimeError):
                self.client.get("/")

    # --- Spanish characters in JSON responses -------------------------------------

    def test_json_responses_keep_spanish_characters_as_utf8(self):
        lesson_id = self.add_lesson(title="Lección de español")
        words = [("año", "year"), ("música", "music"), ("español", "Spanish")]
        for spanish, english in words:
            created = self.client.post(
                "/api/vocabulary",
                json={"lesson_id": lesson_id, "spanish": spanish, "english": english, "example": "¿Qué año es?"},
            )
            self.assertEqual(created.status_code, 201)
            self.assertIn(spanish.encode("utf-8"), created.data)

        response = self.client.get(f"/api/vocabulary?lesson_id={lesson_id}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content_type, "application/json")

        # Raw bytes: real UTF-8 characters, no \u escape sequences.
        raw = response.data
        for text in ("año", "música", "español", "Lección de español", "¿Qué año es?"):
            self.assertIn(text.encode("utf-8"), raw)
        self.assertNotIn(b"\\u00", raw)
        raw.decode("utf-8")  # valid UTF-8 (raises otherwise)

        # Parsed JSON: the same strings and structure as before the change.
        body = response.get_json()
        self.assertEqual([(w["spanish"], w["english"]) for w in body], words)
        for word in body:
            self.assertEqual(word["lesson_title"], "Lección de español")
            self.assertEqual(word["example"], "¿Qué año es?")
            self.assertEqual(
                set(word), {"id", "lesson_id", "lesson_title", "spanish", "english", "gender", "example"}
            )


class SeedTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app(
            {
                "TESTING": True,
                "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
                "SECRET_KEY": "test-secret",
            }
        )

    def test_seed_is_repeat_safe_and_loads_starter_content(self):
        self.assertTrue(seed_database(self.app))
        self.assertFalse(seed_database(self.app))

        with self.app.app_context():
            self.assertEqual(Lesson.query.count(), 12)
            self.assertGreater(Vocabulary.query.count(), 0)
            self.assertGreater(Question.query.count(), 0)
            db.session.remove()
            db.drop_all()


class ConfigTestCase(unittest.TestCase):
    def test_testing_database_override_is_allowed(self):
        app = create_app(
            {
                "TESTING": True,
                "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
            }
        )
        self.assertTrue(app.testing)

    def test_missing_database_configuration_is_rejected(self):
        with self.assertRaises(RuntimeError):
            create_app({"TESTING": False, "SQLALCHEMY_DATABASE_URI": None})

    def test_wrong_database_configuration_is_rejected(self):
        with self.assertRaises(RuntimeError):
            create_app(
                {
                    "TESTING": False,
                    "SQLALCHEMY_DATABASE_URI": "postgresql://localhost/another_database",
                }
            )


if __name__ == "__main__":
    unittest.main()
