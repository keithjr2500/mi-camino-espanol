"""Database isolation safeguard tests (PLAN.md Section 12 and Section 21 C1).

These tests never connect to a real database:
* check_database_url() only parses URLs; it does not connect.
* create_app() tests replace db.init_app with a mock, so even a mistake
  cannot reach PostgreSQL.
"""

import unittest
from unittest import mock

from app import create_app
from app.config import Config, check_database_url
from app.models import db

# Fake URL shaped like the real app database. The password is not real.
FAKE_APP_DATABASE_URL = "postgresql+psycopg://fake_user:not-a-real-password@localhost:5432/spanish_learning"


class TestingDatabaseGuardTestCase(unittest.TestCase):
    """While TESTING=True, only in-memory SQLite is accepted (fail closed)."""

    def assert_rejected_during_testing(self, url):
        with self.assertRaises(RuntimeError):
            check_database_url(url, allow_test_database=True)

    # 1
    def test_rejects_real_spanish_learning_postgresql_database(self):
        self.assert_rejected_during_testing(FAKE_APP_DATABASE_URL)

    # 2
    def test_rejects_dedicated_postgresql_test_database(self):
        self.assert_rejected_during_testing("postgresql://localhost/spanish_learning_test")

    # 3
    def test_rejects_file_based_sqlite_databases(self):
        for url in ("sqlite:///test.db", "sqlite:////tmp/test.db", "sqlite:///"):
            with self.subTest(url=url):
                self.assert_rejected_during_testing(url)

    # 4
    def test_accepts_sqlite_memory_url(self):
        check_database_url("sqlite:///:memory:", allow_test_database=True)

    # 5
    def test_accepts_bare_sqlite_url(self):
        check_database_url("sqlite://", allow_test_database=True)

    # Extra negative tests: options or alternate forms that could bypass the rule.
    def test_rejects_query_options_and_sqlite_uri_filenames(self):
        for url in (
            "sqlite:///:memory:?uri=true",
            "sqlite:///file::memory:?cache=shared",
            "sqlite:///file:test.db?mode=rwc&uri=true",
        ):
            with self.subTest(url=url):
                self.assert_rejected_during_testing(url)

    def test_rejects_unapproved_drivers_hosts_and_credentials(self):
        for url in (
            "sqlite+aiosqlite:///:memory:",
            "sqlite+pysqlcipher://:secret@/:memory:",
            "sqlite://somehost/:memory:",
            "mysql://localhost/spanish_learning",
        ):
            with self.subTest(url=url):
                self.assert_rejected_during_testing(url)

    def test_rejects_lookalike_memory_paths(self):
        for url in ("sqlite:///:memory: ", "sqlite:///./:memory:"):
            with self.subTest(url=url):
                self.assert_rejected_during_testing(url)

    def test_rejects_missing_and_unparseable_urls(self):
        for url in (None, "", "not a database url"):
            with self.subTest(url=url):
                self.assert_rejected_during_testing(url)

    def test_error_message_never_contains_the_url_or_password(self):
        with self.assertRaises(RuntimeError) as caught:
            check_database_url(FAKE_APP_DATABASE_URL, allow_test_database=True)
        message = str(caught.exception)
        self.assertNotIn("not-a-real-password", message)
        self.assertNotIn(FAKE_APP_DATABASE_URL, message)
        self.assertIsNone(caught.exception.__cause__)


class NormalDatabaseGuardTestCase(unittest.TestCase):
    # 6
    def test_non_testing_validation_is_preserved(self):
        check_database_url(FAKE_APP_DATABASE_URL)  # the real app database is still accepted
        with self.assertRaises(RuntimeError):
            check_database_url("postgresql://localhost/another_database")
        with self.assertRaises(RuntimeError):
            check_database_url(None)


class CreateAppIsolationTestCase(unittest.TestCase):
    """The guard runs inside create_app() before db.init_app()."""

    # 7
    def test_testing_without_database_override_is_rejected(self):
        # Simulate a .env that points at the real database, then forget the override.
        with mock.patch.object(Config, "SQLALCHEMY_DATABASE_URI", FAKE_APP_DATABASE_URL), \
             mock.patch.object(db, "init_app") as fake_init_app:
            with self.assertRaises(RuntimeError):
                create_app({"TESTING": True})
        fake_init_app.assert_not_called()

    # 8
    def test_unsafe_configurations_never_reach_db_init_app(self):
        unsafe_overrides = (
            {"TESTING": True, "SQLALCHEMY_DATABASE_URI": FAKE_APP_DATABASE_URL},
            {"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///test.db"},
            {"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:?uri=true"},
        )
        for overrides in unsafe_overrides:
            with self.subTest(database=overrides["SQLALCHEMY_DATABASE_URI"]):
                with mock.patch.object(db, "init_app") as fake_init_app:
                    with self.assertRaises(RuntimeError):
                        create_app(overrides)
                fake_init_app.assert_not_called()

    def test_approved_configuration_reaches_db_init_app(self):
        with mock.patch.object(db, "init_app") as fake_init_app:
            app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:"})
        fake_init_app.assert_called_once_with(app)


if __name__ == "__main__":
    unittest.main()
