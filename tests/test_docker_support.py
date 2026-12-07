"""Tests for the pieces the Docker stack relies on.

* GET /api/health, used by the Compose health check.
* POLLY_SYNTHESIS_ENABLED, the switch that makes paid Polly calls impossible
  in Docker: with it off, /api/generate answers 503 before any AWS client is
  created, even if a client could be created.
"""

import os
import unittest
from unittest.mock import patch

from sqlalchemy.exc import OperationalError

from app import create_app, speech
from app.config import env_flag
from app.models import AudioGeneration, Lesson, Vocabulary, db


def make_app(**overrides):
    config = {"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:", "SECRET_KEY": "test"}
    config.update(overrides)
    return create_app(config)


class HealthTests(unittest.TestCase):
    def setUp(self):
        self.app = make_app()
        self.client = self.app.test_client()

    def test_health_is_ok_when_the_database_answers(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok"})

    def test_health_is_503_when_the_database_is_down(self):
        with patch("app.api.db.session.execute", side_effect=OperationalError("SELECT 1", {}, Exception())):
            response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(set(response.get_json()), {"error"})


class EnvFlagTests(unittest.TestCase):
    def test_unset_uses_the_default(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop("SOME_TEST_FLAG", None)
            self.assertTrue(env_flag("SOME_TEST_FLAG", default=True))
            self.assertFalse(env_flag("SOME_TEST_FLAG", default=False))

    def test_accepted_values(self):
        for value, expected in [
            ("true", True), ("TRUE", True), ("1", True), ("yes", True), ("on", True), (" true ", True),
            ("false", False), ("False", False), ("0", False), ("no", False), ("off", False),
        ]:
            with self.subTest(value=value), patch.dict(os.environ, {"SOME_TEST_FLAG": value}):
                self.assertIs(env_flag("SOME_TEST_FLAG", default=not expected), expected)

    def test_anything_else_stops_startup(self):
        for value in ["", "flase", "disabled", "2"]:
            with self.subTest(value=value), patch.dict(os.environ, {"SOME_TEST_FLAG": value}):
                with self.assertRaises(RuntimeError):
                    env_flag("SOME_TEST_FLAG", default=True)


class SynthesisDisabledTests(unittest.TestCase):
    def setUp(self):
        self.app = make_app(POLLY_SYNTHESIS_ENABLED=False)
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()
            lesson = Lesson(title="Greetings", level="A1", description="", position=1)
            db.session.add(Vocabulary(lesson=lesson, spanish="hola", english="hello"))
            db.session.commit()
        speech._client = None
        self.addCleanup(setattr, speech, "_client", None)

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def test_generate_returns_503_without_creating_or_using_a_client(self):
        # Even a working client must not be touched: both ways of reaching AWS are watched.
        with patch("app.speech.boto3.client") as boto_client, patch(
            "app.speech.get_polly_client", wraps=speech.get_polly_client
        ) as get_client, self.assertLogs("app.speech", "WARNING") as logs:
            for body in ({"text": "hola"}, {"vocabularyId": 1}):
                with self.subTest(body=body):
                    response = self.client.post("/api/generate", json=body)
                    self.assertEqual(response.status_code, 503)
                    self.assertEqual(
                        response.get_json(),
                        {"error": "Pronunciation is temporarily unavailable. Please try again later."},
                    )
        boto_client.assert_not_called()
        get_client.assert_not_called()
        self.assertIn("WARNING:app.speech:Polly synthesis is disabled by configuration.", logs.output)
        with self.app.app_context():
            self.assertEqual(AudioGeneration.query.count(), 0)

    def test_validation_and_404_still_come_first(self):
        self.assertEqual(self.client.post("/api/generate", json={"text": ""}).status_code, 400)
        self.assertEqual(self.client.post("/api/generate", json={"vocabularyId": 99}).status_code, 404)

    @unittest.skipIf("POLLY_SYNTHESIS_ENABLED" in os.environ, "the shell sets the flag explicitly")
    def test_synthesis_is_on_by_default_for_local_development(self):
        self.assertIs(make_app().config["POLLY_SYNTHESIS_ENABLED"], True)

    def test_no_app_context_means_disabled(self):
        self.assertFalse(speech.synthesis_enabled())


if __name__ == "__main__":
    unittest.main()
