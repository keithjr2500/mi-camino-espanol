"""Tests for Amazon Polly pronunciation, generation history and statistics.

No test reaches AWS:
* app.speech.get_polly_client is replaced in every test by a function that
  fails, so a test that forgets to install a stub errors instead of calling AWS;
* stubs are botocore Stubber clients created with unsigned requests and empty
  AWS config paths, so no credentials or AWS config files are ever looked up;
* the app itself refuses to create a real Polly client while TESTING is on.
The database is the usual throwaway in-memory SQLite database.
"""

import base64
import io
import json
import logging
import os
import unittest
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import botocore.session
from botocore import UNSIGNED
from botocore.config import Config
from botocore.exceptions import (
    ConnectTimeoutError,
    EndpointConnectionError,
    NoCredentialsError,
    ReadTimeoutError,
)
from botocore.response import StreamingBody
from botocore.stub import Stubber
from sqlalchemy.exc import OperationalError

from app import create_app, speech
from app.models import Attempt, AudioGeneration, Lesson, Question, Vocabulary, db
from create_audio_table import create_audio_table

# Keep a reference to the real function before tests replace it.
REAL_GET_POLLY_CLIENT = speech.get_polly_client

FAKE_MP3 = b"ID3\x04\x00fake-mp3-bytes"
AWS_ISOLATION_ENV = {
    "AWS_CONFIG_FILE": os.devnull,
    "AWS_SHARED_CREDENTIALS_FILE": os.devnull,
    "AWS_EC2_METADATA_DISABLED": "true",
}
EXPECTED_PARAMS = {
    "Engine": "neural",
    "OutputFormat": "mp3",
    "TextType": "text",
    "VoiceId": "Lupe",
}


class TrackingStream(io.BytesIO):
    """An audio stream that records how it was read and whether it was closed."""

    def __init__(self, data=b"", read_error=None):
        super().__init__(data)
        self.read_error = read_error
        self.read_sizes = []
        self.was_closed = False

    def read(self, size=-1):
        self.read_sizes.append(size)
        if self.read_error is not None:
            raise self.read_error
        return super().read(size)

    def close(self):
        self.was_closed = True
        super().close()


def polly_response(stream, content_type="audio/mpeg"):
    return {
        "AudioStream": StreamingBody(stream, len(stream.getvalue())),
        "ContentType": content_type,
        "RequestCharacters": 6,
    }


class SpeechTestCase(unittest.TestCase):
    def setUp(self):
        env = patch.dict(os.environ, AWS_ISOLATION_ENV)
        env.start()
        self.addCleanup(env.stop)

        self.app = create_app(
            {"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:", "SECRET_KEY": "test-secret"}
        )
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()

        speech._client = None
        self.addCleanup(setattr, speech, "_client", None)
        # Keep expected warnings out of the test output (assertLogs still sees them).
        quiet = patch.multiple(speech.logger, propagate=False, handlers=[logging.NullHandler()])
        quiet.start()
        self.addCleanup(quiet.stop)
        # Fail closed: requesting a Polly client without a stub is an error.
        patcher = patch(
            "app.speech.get_polly_client",
            side_effect=AssertionError("Polly client requested without a stub"),
        )
        self.get_client = patcher.start()
        self.addCleanup(patcher.stop)

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    # -- helpers ------------------------------------------------------------

    def use_stubbed_polly(self):
        client = botocore.session.get_session().create_client(
            "polly", region_name="us-east-1", config=Config(signature_version=UNSIGNED)
        )
        stubber = Stubber(client)
        stubber.activate()
        self.addCleanup(stubber.deactivate)
        self.get_client.side_effect = None
        self.get_client.return_value = client
        return stubber

    def use_mock_polly(self):
        client = MagicMock()
        self.get_client.side_effect = None
        self.get_client.return_value = client
        return client

    def add_word(self, spanish="el año"):
        with self.app.app_context():
            lesson = Lesson(title="Numbers", level="A1", description="", position=1)
            word = Vocabulary(lesson=lesson, spanish=spanish, english="the year", gender="masculine")
            db.session.add(word)
            db.session.commit()
            return word.id

    def add_generation(self, text="hola", voice_id="Lupe", size=100, created_at=None):
        with self.app.app_context():
            generation = AudioGeneration(text_content=text, voice_id=voice_id, audio_size=size)
            if created_at is not None:
                generation.created_at = created_at
            db.session.add(generation)
            db.session.commit()
            return generation.id

    def generation_count(self):
        with self.app.app_context():
            return AudioGeneration.query.count()

    def generate(self, body):
        return self.client.post("/api/generate", json=body)

    def assert_safe_failure(self, response, status):
        self.assertEqual(response.status_code, status)
        self.assertEqual(set(response.get_json()), {"error"})
        self.assertEqual(self.generation_count(), 0)


class GenerateSuccessTests(SpeechTestCase):
    def test_text_request_returns_base64_audio_and_saves_history(self):
        stubber = self.use_stubbed_polly()
        stream = TrackingStream(FAKE_MP3)
        stubber.add_response("synthesize_speech", polly_response(stream), {**EXPECTED_PARAMS, "Text": "el año"})

        response = self.generate({"text": "  el año ", "voiceId": "Lupe"})

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(set(body), {"id", "audioData", "size", "contentType", "voiceId"})
        self.assertEqual(base64.b64decode(body["audioData"], validate=True), FAKE_MP3)
        self.assertEqual(body["size"], len(FAKE_MP3))
        self.assertEqual(body["contentType"], "audio/mpeg")
        self.assertEqual(body["voiceId"], "Lupe")
        stubber.assert_no_pending_responses()
        self.assertTrue(stream.was_closed)

        with self.app.app_context():
            saved = db.session.get(AudioGeneration, body["id"])
            self.assertEqual(saved.text_content, "el año")
            self.assertEqual(saved.voice_id, "Lupe")
            self.assertEqual(saved.audio_size, len(FAKE_MP3))

    def test_voice_and_engine_default_to_lupe_neural(self):
        stubber = self.use_stubbed_polly()
        stubber.add_response(
            "synthesize_speech", polly_response(TrackingStream(FAKE_MP3)), {**EXPECTED_PARAMS, "Text": "hola"}
        )
        response = self.generate({"text": "hola", "engine": "neural"})
        self.assertEqual(response.status_code, 200)
        stubber.assert_no_pending_responses()

    def test_vocabulary_id_pronounces_the_stored_word_without_changing_it(self):
        word_id = self.add_word("  el año ")
        stubber = self.use_stubbed_polly()
        stubber.add_response(
            "synthesize_speech", polly_response(TrackingStream(FAKE_MP3)), {**EXPECTED_PARAMS, "Text": "el año"}
        )

        response = self.generate({"vocabularyId": word_id})

        self.assertEqual(response.status_code, 200)
        stubber.assert_no_pending_responses()
        with self.app.app_context():
            word = db.session.get(Vocabulary, word_id)
            self.assertEqual(word.spanish, "  el año ")
            self.assertEqual(Vocabulary.query.count(), 1)

    def test_accepts_exactly_120_characters_counted_like_python(self):
        text = "ñ" * 119 + "😀"
        stubber = self.use_stubbed_polly()
        stubber.add_response(
            "synthesize_speech", polly_response(TrackingStream(FAKE_MP3)), {**EXPECTED_PARAMS, "Text": text}
        )
        self.assertEqual(self.generate({"text": text}).status_code, 200)


class GenerateValidationTests(SpeechTestCase):
    def test_invalid_requests_are_rejected_before_any_aws_client_exists(self):
        cases = [
            ({}, "text"),
            ({"text": "hola", "vocabularyId": 1}, "text"),
            ({"text": ""}, "text"),
            ({"text": "   "}, "text"),
            ({"text": "a" * 121}, "text"),
            ({"text": 123}, "text"),
            ({"text": None}, "text"),
            ({"vocabularyId": 0}, "vocabularyId"),
            ({"vocabularyId": -1}, "vocabularyId"),
            ({"vocabularyId": "3"}, "vocabularyId"),
            ({"vocabularyId": True}, "vocabularyId"),
            ({"vocabularyId": 1.5}, "vocabularyId"),
            ({"vocabularyId": 2**31}, "vocabularyId"),
            ({"text": "hola", "voiceId": "Joanna"}, "voiceId"),
            ({"text": "hola", "voiceId": ["Lupe"]}, "voiceId"),
            ({"text": "hola", "voiceId": None}, "voiceId"),
            ({"text": "hola", "engine": "standard"}, "engine"),
            ({"text": "hola", "outputFormat": "pcm"}, "outputFormat"),
        ]
        for body, field in cases:
            with self.subTest(body=body):
                response = self.generate(body)
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.get_json()["details"])
        self.get_client.assert_not_called()
        self.assertEqual(self.generation_count(), 0)

    def test_malformed_non_json_and_non_object_bodies_are_rejected(self):
        requests = [
            {"data": '{"text": "hola"', "content_type": "application/json"},
            {"data": '{"text": "hola"}', "content_type": "text/plain"},
            {"data": "text=hola", "content_type": "application/x-www-form-urlencoded"},
            {"data": '["hola"]', "content_type": "application/json"},
        ]
        for kwargs in requests:
            with self.subTest(content_type=kwargs["content_type"], data=kwargs["data"]):
                response = self.client.post("/api/generate", **kwargs)
                self.assertEqual(response.status_code, 400)
                self.assertIn("body", response.get_json()["details"])
        self.get_client.assert_not_called()

    def test_missing_vocabulary_record_returns_404_without_calling_polly(self):
        response = self.generate({"vocabularyId": 999})
        self.assertEqual(response.status_code, 404)
        self.get_client.assert_not_called()

    def test_oversized_body_returns_413_json(self):
        body = json.dumps({"text": "hola", "voiceId": "Lupe" + " " * 5000})
        response = self.client.post("/api/generate", data=body, content_type="application/json")
        self.assertEqual(response.status_code, 413)
        self.assertEqual(response.get_json(), {"error": "The request body is too large."})
        self.get_client.assert_not_called()

    def test_body_limit_does_not_apply_to_other_routes(self):
        # 2000 escaped characters is about 12 KB, far over the generate limit.
        body = json.dumps({"title": "Long lesson", "level": "A1", "description": "ñ" * 2000})
        response = self.client.post("/api/lessons", data=body, content_type="application/json")
        self.assertEqual(response.status_code, 201)

    def test_service_refuses_unvalidated_input_even_if_called_directly(self):
        client = self.use_mock_polly()
        with self.assertRaises(ValueError):
            speech.synthesize_speech("hola", "Joanna")
        with self.assertRaises(ValueError):
            speech.synthesize_speech("a" * 121, "Lupe")
        client.synthesize_speech.assert_not_called()


class GenerateFailureTests(SpeechTestCase):
    def test_aws_error_codes_map_to_fixed_safe_messages(self):
        cases = [
            ("ThrottlingException", 400, 503),
            ("AccessDeniedException", 403, 503),
            ("ExpiredTokenException", 403, 503),
            ("UnrecognizedClientException", 403, 503),
            ("ServiceFailureException", 500, 503),
            ("TextLengthExceededException", 400, 502),
            ("ValidationException", 400, 502),
        ]
        for code, aws_status, expected in cases:
            with self.subTest(code=code):
                stubber = self.use_stubbed_polly()
                stubber.add_client_error(
                    "synthesize_speech",
                    service_error_code=code,
                    service_message="arn:aws:iam::123456789012:user/secret-detail",
                    http_status_code=aws_status,
                )
                with self.assertLogs("app.speech", "WARNING") as logs:
                    response = self.generate({"text": "hola"})
                self.assert_safe_failure(response, expected)
                # The log names the error code only, never AWS's message.
                self.assertEqual(logs.output, [f"WARNING:app.speech:Polly returned an error: {code}"])
                text = response.get_data(as_text=True)
                self.assertNotIn("arn:aws", text)
                self.assertNotIn(code, text)

    def test_credential_and_connection_errors_return_503(self):
        errors = [
            NoCredentialsError(),
            ConnectTimeoutError(endpoint_url="https://polly.us-east-1.amazonaws.com"),
            ReadTimeoutError(endpoint_url="https://polly.us-east-1.amazonaws.com"),
            EndpointConnectionError(endpoint_url="https://polly.us-east-1.amazonaws.com"),
        ]
        for error in errors:
            with self.subTest(error=type(error).__name__):
                self.use_mock_polly().synthesize_speech.side_effect = error
                response = self.generate({"text": "hola"})
                self.assert_safe_failure(response, 503)
                self.assertNotIn("amazonaws", response.get_data(as_text=True))

    def test_empty_audio_returns_502_and_closes_the_stream(self):
        stream = TrackingStream(b"")
        self.use_mock_polly().synthesize_speech.return_value = polly_response(stream)
        self.assert_safe_failure(self.generate({"text": "hola"}), 502)
        self.assertTrue(stream.was_closed)

    def test_oversized_audio_is_rejected_with_a_bounded_read(self):
        stream = TrackingStream(b"x" * 50)
        self.use_mock_polly().synthesize_speech.return_value = polly_response(stream)
        with patch("app.speech.MAX_AUDIO_BYTES", 10):
            response = self.generate({"text": "hola"})
        self.assert_safe_failure(response, 502)
        self.assertTrue(stream.was_closed)
        self.assertEqual(stream.read_sizes, [11])  # never more than the cap + 1

    def test_failed_reads_close_the_stream(self):
        cases = [
            (OSError("connection reset"), 502),
            (ReadTimeoutError(endpoint_url="https://polly.us-east-1.amazonaws.com"), 503),
        ]
        for error, expected in cases:
            with self.subTest(error=type(error).__name__):
                stream = TrackingStream(FAKE_MP3, read_error=error)
                self.use_mock_polly().synthesize_speech.return_value = polly_response(stream)
                self.assert_safe_failure(self.generate({"text": "hola"}), expected)
                self.assertTrue(stream.was_closed)

    def test_unexpected_content_type_returns_502_and_closes_the_stream(self):
        stream = TrackingStream(FAKE_MP3)
        self.use_mock_polly().synthesize_speech.return_value = polly_response(stream, "audio/ogg")
        self.assert_safe_failure(self.generate({"text": "hola"}), 502)
        self.assertTrue(stream.was_closed)
        self.assertEqual(stream.read_sizes, [])

    def test_missing_audio_stream_returns_502(self):
        self.use_mock_polly().synthesize_speech.return_value = {"ContentType": "audio/mpeg"}
        self.assert_safe_failure(self.generate({"text": "hola"}), 502)

    def test_database_failure_after_synthesis_rolls_back_and_returns_no_audio(self):
        self.use_mock_polly().synthesize_speech.return_value = polly_response(TrackingStream(FAKE_MP3))
        with patch("app.api.db.session.commit", side_effect=OperationalError("insert", {}, Exception())):
            response = self.generate({"text": "hola"})
        self.assert_safe_failure(response, 503)
        self.assertNotIn("audioData", response.get_json())

        # The rolled-back session is usable again for the next request.
        self.use_mock_polly().synthesize_speech.return_value = polly_response(TrackingStream(FAKE_MP3))
        self.assertEqual(self.generate({"text": "hola"}).status_code, 200)
        self.assertEqual(self.generation_count(), 1)


class HistoryAndStatsTests(SpeechTestCase):
    def test_history_is_empty_without_generations(self):
        response = self.client.get("/api/history")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), [])

    def test_history_returns_newest_20_with_id_as_tie_breaker(self):
        same_time = datetime(2026, 12, 6, 12, 0, tzinfo=timezone.utc)
        ids = [self.add_generation(text=f"palabra {n}", created_at=same_time) for n in range(22)]

        items = self.client.get("/api/history").get_json()

        self.assertEqual([item["id"] for item in items], sorted(ids, reverse=True)[:20])

    def test_history_orders_by_time_before_id(self):
        # The record with the LOWER id is the newer one, so ordering by id alone would fail.
        newer = self.add_generation(text="hoy", created_at=datetime(2026, 12, 7, tzinfo=timezone.utc))
        older = self.add_generation(text="ayer", created_at=datetime(2026, 12, 5, tzinfo=timezone.utc))
        items = self.client.get("/api/history").get_json()
        self.assertEqual([item["id"] for item in items], [newer, older])

    def test_history_item_shape_truncation_and_spanish_text(self):
        self.add_generation(text="¿Cómo estás? " + "ñ" * 60, size=321)
        item = self.client.get("/api/history").get_json()[0]
        self.assertEqual(set(item), {"id", "text", "voiceId", "size", "createdAt"})
        self.assertEqual(item["text"], ("¿Cómo estás? " + "ñ" * 60)[:50] + "...")
        self.assertEqual(item["voiceId"], "Lupe")
        self.assertEqual(item["size"], 321)
        self.assertIsInstance(item["createdAt"], str)

    def test_stats_without_generations(self):
        response = self.client.get("/api/stats")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"totalGenerations": 0, "mostUsedVoice": None})

    def test_stats_count_and_most_used_voice_with_deterministic_ties(self):
        self.add_generation(voice_id="Lupe")
        self.add_generation(voice_id="Pedro")
        self.assertEqual(
            self.client.get("/api/stats").get_json(), {"totalGenerations": 2, "mostUsedVoice": "Lupe"}
        )
        self.add_generation(voice_id="Pedro")
        self.assertEqual(
            self.client.get("/api/stats").get_json(), {"totalGenerations": 3, "mostUsedVoice": "Pedro"}
        )

    def test_history_and_stats_never_request_a_polly_client(self):
        self.client.get("/api/history")
        self.client.get("/api/stats")
        self.get_client.assert_not_called()


class PollyClientTests(SpeechTestCase):
    def test_real_client_creation_is_refused_while_testing(self):
        with patch("app.speech.boto3.client") as boto_client, self.app.app_context():
            with self.assertRaises(RuntimeError):
                REAL_GET_POLLY_CLIENT()
        boto_client.assert_not_called()

    def test_client_is_created_lazily_once_with_bounded_settings(self):
        with patch("app.speech.boto3.client") as boto_client:
            self.assertIsNone(speech._client)  # creating the app made no client
            first = REAL_GET_POLLY_CLIENT()
            second = REAL_GET_POLLY_CLIENT()
        self.assertIs(first, second)
        boto_client.assert_called_once_with("polly", config=speech.CLIENT_CONFIG)

        config = speech.CLIENT_CONFIG
        self.assertEqual(config.region_name, "us-east-1")
        self.assertEqual(config.connect_timeout, 2)
        self.assertEqual(config.read_timeout, 5)
        self.assertEqual(config.retries, {"mode": "standard", "total_max_attempts": 2})


class GenerateCorsTests(SpeechTestCase):
    def preflight(self, origin):
        return self.client.options(
            "/api/generate",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )

    def test_preflight_is_allowed_only_for_approved_origins(self):
        approved = self.preflight("http://127.0.0.1:5173")
        self.assertEqual(approved.headers.get("Access-Control-Allow-Origin"), "http://127.0.0.1:5173")
        self.assertIsNone(self.preflight("http://evil.example").headers.get("Access-Control-Allow-Origin"))
        self.get_client.assert_not_called()


class CreateAudioTableScriptTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:"})
        self.messages = []
        with self.app.app_context():
            for model in (Lesson, Vocabulary, Question, Attempt):
                model.__table__.create(bind=db.engine)
            db.session.add(Lesson(title="Greetings", level="A1", description="", position=1))
            db.session.commit()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def has_audio_table(self):
        from sqlalchemy import inspect

        with self.app.app_context():
            return inspect(db.engine).has_table("audio_generations")

    def test_check_mode_changes_nothing(self):
        self.assertFalse(create_audio_table(self.app, apply=False, out=self.messages.append))
        self.assertFalse(self.has_audio_table())

    def test_apply_creates_only_the_audio_table_and_is_repeatable(self):
        self.assertTrue(create_audio_table(self.app, apply=True, out=self.messages.append))
        self.assertTrue(self.has_audio_table())
        self.assertTrue(create_audio_table(self.app, apply=True, out=self.messages.append))
        self.assertIn("already exists", self.messages[-1])
        with self.app.app_context():
            self.assertEqual(Lesson.query.count(), 1)

    def test_refuses_when_the_original_tables_are_missing(self):
        with self.app.app_context():
            Attempt.__table__.drop(bind=db.engine)
        self.assertFalse(create_audio_table(self.app, apply=True, out=self.messages.append))
        self.assertFalse(self.has_audio_table())


if __name__ == "__main__":
    unittest.main()
