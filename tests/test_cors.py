"""Restricted Flask-CORS tests (Decision C, PLAN.md Section 21 L1).

Every test builds the app with TESTING on and an explicit in-memory SQLite
database, so the fail-closed guard in app/config.py applies and PostgreSQL is
never touched.

Remember while reading these tests: CORS headers only tell a *browser* whether
page JavaScript may read a response. They are not authentication or
authorization, and the server still runs requests from any origin.
"""

import unittest

from app import create_app
from app.models import db

TEST_CONFIG = {
    "TESTING": True,
    "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
    "SECRET_KEY": "test-secret",
}

LOCALHOST_ORIGIN = "http://localhost:5173"
LOOPBACK_ORIGIN = "http://127.0.0.1:5173"
UNAPPROVED_ORIGIN = "http://evil.example"

HTML_ROUTES = ["/", "/lessons", "/flashcards", "/practice", "/review", "/progress", "/manage"]

ALLOW_ORIGIN = "Access-Control-Allow-Origin"
ALLOW_METHODS = "Access-Control-Allow-Methods"
ALLOW_HEADERS = "Access-Control-Allow-Headers"
ALLOW_CREDENTIALS = "Access-Control-Allow-Credentials"


def header_values(response, name):
    """Return a comma-separated header as a set of lowercase values."""
    raw = response.headers.get(name, "")
    return {value.strip().lower() for value in raw.split(",") if value.strip()}


class CorsTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app(dict(TEST_CONFIG))
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def preflight(self, path, origin, method="POST", headers="Content-Type", **extra_headers):
        request_headers = {"Origin": origin, "Access-Control-Request-Method": method, **extra_headers}
        if headers:
            request_headers["Access-Control-Request-Headers"] = headers
        return self.client.options(path, headers=request_headers)

    # 1
    def test_localhost_origin_is_allowed_on_api(self):
        response = self.client.get("/api/lessons", headers={"Origin": LOCALHOST_ORIGIN})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get(ALLOW_ORIGIN), LOCALHOST_ORIGIN)
        self.assertIn("origin", header_values(response, "Vary"))

        # CORS_ALWAYS_SEND = False: a request without Origin (same-origin page,
        # curl, server code) gets the normal response and no CORS headers.
        no_origin = self.client.get("/api/lessons")
        self.assertEqual(no_origin.status_code, 200)
        self.assertNotIn(ALLOW_ORIGIN, no_origin.headers)

    # 2
    def test_loopback_ip_origin_is_allowed_on_api(self):
        response = self.client.get("/api/options", headers={"Origin": LOOPBACK_ORIGIN})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get(ALLOW_ORIGIN), LOOPBACK_ORIGIN)

    # 3
    def test_unapproved_origins_receive_no_cors_headers(self):
        expected_body = self.client.get("/api/options").get_json()
        unapproved = [
            UNAPPROVED_ORIGIN,
            "http://localhost:3000",
            "http://localhost:5174",
            "https://localhost:5173",
            "http://localhost:5173.evil.example",
            "null",
        ]
        for origin in unapproved:
            with self.subTest(origin=origin):
                response = self.client.get("/api/options", headers={"Origin": origin})
                self.assertNotIn(ALLOW_ORIGIN, response.headers)
                # The server still handled the request and returned the data.
                # Only a browser would hide it from the page's JavaScript.
                # CORS is not server-side authorization.
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.get_json(), expected_body)

    # 4
    def test_preflight_for_json_post_from_approved_origin(self):
        response = self.preflight("/api/vocabulary", LOCALHOST_ORIGIN)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get(ALLOW_ORIGIN), LOCALHOST_ORIGIN)
        self.assertEqual(header_values(response, ALLOW_METHODS), {"get", "post", "options"})
        self.assertEqual(header_values(response, ALLOW_HEADERS), {"content-type"})

    # 5
    def test_preflight_from_unapproved_origin_is_not_granted(self):
        response = self.preflight("/api/vocabulary", UNAPPROVED_ORIGIN)
        self.assertNotIn(ALLOW_ORIGIN, response.headers)
        self.assertNotIn(ALLOW_METHODS, response.headers)
        self.assertNotIn(ALLOW_HEADERS, response.headers)

    # 6
    def test_preflight_rejects_unapproved_method_and_header(self):
        for method in ("PUT", "DELETE"):
            with self.subTest(method=method):
                response = self.preflight("/api/lessons/1", LOCALHOST_ORIGIN, method=method)
                # No Allow-Methods header means the browser blocks the real request.
                self.assertNotIn(ALLOW_METHODS, response.headers)

        with self.subTest(header="Authorization"):
            response = self.preflight("/api/vocabulary", LOCALHOST_ORIGIN, headers="Content-Type, Authorization")
            self.assertNotIn("authorization", header_values(response, ALLOW_HEADERS))
            self.assertIn("content-type", header_values(response, ALLOW_HEADERS))

    # 7
    def test_cors_is_limited_to_api_routes(self):
        for path in HTML_ROUTES:
            with self.subTest(path=path):
                response = self.client.get(path, headers={"Origin": LOCALHOST_ORIGIN})
                self.assertEqual(response.status_code, 200)
                self.assertIn("text/html", response.content_type)
                self.assertNotIn(ALLOW_ORIGIN, response.headers)

        # The pattern is anchored at "/api/", so a look-alike path is not covered.
        lookalike = self.client.get("/apiary", headers={"Origin": LOCALHOST_ORIGIN})
        self.assertEqual(lookalike.status_code, 404)
        self.assertNotIn(ALLOW_ORIGIN, lookalike.headers)

    # 8
    def test_credentialed_cors_is_disabled(self):
        self.assertIs(self.app.config["CORS_SUPPORTS_CREDENTIALS"], False)

        simple = self.client.get("/api/lessons", headers={"Origin": LOCALHOST_ORIGIN, "Cookie": "session=x"})
        preflight = self.preflight("/api/vocabulary", LOCALHOST_ORIGIN, Cookie="session=x")
        for name, response in (("simple", simple), ("preflight", preflight)):
            with self.subTest(request=name):
                self.assertNotIn(ALLOW_CREDENTIALS, response.headers)
                self.assertNotEqual(response.headers.get(ALLOW_ORIGIN), "*")
                self.assertEqual(response.headers.get(ALLOW_ORIGIN), LOCALHOST_ORIGIN)


if __name__ == "__main__":
    unittest.main()
