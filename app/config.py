"""Application configuration loaded from environment variables.

Credentials are never hardcoded. Put them in a local .env file (see .env.example).
"""

import os

from dotenv import load_dotenv
from sqlalchemy.engine import make_url

# Read variables from a .env file in the project root, if one exists.
load_dotenv()

# Safety guard: this project only ever works with its own dedicated database.
EXPECTED_DATABASE_NAME = "spanish_learning"

# Lessons at or above this accuracy are considered "on target".
TARGET_ACCURACY = 80

# Number of questions in the daily practice test.
DAILY_TEST_SIZE = 10

# --- CORS (Decision C) -------------------------------------------------------
# CORS tells a *browser* which other origins may read API responses. It is NOT
# authentication or authorization: it never identifies a user, and clients
# outside a browser (curl, scripts) ignore it. The server still runs every
# request it receives, whatever the Origin.

# Anchored regex: matches "/api/..." only, never "/apiary" or HTML pages.
CORS_API_PATTERN = r"^/api/.*$"

# Plain strings (no regex characters), so Flask-Cors compares them exactly and
# look-alikes such as "http://localhost:5173.evil.example" do not match.
CORS_APPROVED_ORIGINS = ("http://localhost:5173", "http://127.0.0.1:5173")
CORS_APPROVED_METHODS = ("GET", "POST", "OPTIONS")
CORS_APPROVED_HEADERS = ("Content-Type",)


class Config:
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-not-secret")
    # Keep non-ASCII characters (like ñ and á) readable in JSON responses.
    JSON_AS_ASCII = False

    # Flask-Cors option names, so even a bare CORS(app) would stay restricted.
    CORS_RESOURCES = CORS_API_PATTERN
    CORS_ORIGINS = list(CORS_APPROVED_ORIGINS)
    CORS_METHODS = list(CORS_APPROVED_METHODS)
    CORS_ALLOW_HEADERS = list(CORS_APPROVED_HEADERS)
    CORS_SUPPORTS_CREDENTIALS = False  # never send Access-Control-Allow-Credentials
    CORS_SEND_WILDCARD = False  # echo the approved origin, never "*"
    CORS_ALWAYS_SEND = False  # no CORS headers on requests without an Origin


# Automated tests may only use a throwaway in-memory SQLite database.
# "sqlite://" (database None) and "sqlite:///:memory:" both mean exactly that.
APPROVED_TEST_DRIVERS = {"sqlite", "sqlite+pysqlite"}
APPROVED_TEST_DATABASES = {None, ":memory:"}

TEST_DATABASE_ERROR = (
    "Testing is enabled, but the database is not an approved in-memory SQLite "
    "database (use sqlite:///:memory:). Refusing to continue so tests cannot "
    f"modify the '{EXPECTED_DATABASE_NAME}' database."
)


def check_database_url(url, allow_test_database=False):
    """Raise a clear error if DATABASE_URL is missing or unsafe.

    allow_test_database is True when TESTING is on. It does not skip validation:
    it applies the stricter test rule (fail closed), which accepts only an
    in-memory SQLite database. Error messages never include the URL itself,
    because a database URL can contain a password.
    """
    if not url:
        raise RuntimeError(
            "DATABASE_URL is not set. Copy .env.example to .env and fill in your connection details."
        )
    if allow_test_database:
        check_test_database_url(url)
        return
    database_name = make_url(url).database
    if database_name != EXPECTED_DATABASE_NAME:
        raise RuntimeError(
            f"DATABASE_URL points at '{database_name}', but this app only uses the "
            f"'{EXPECTED_DATABASE_NAME}' database. Refusing to continue so other databases stay untouched."
        )


def check_test_database_url(url):
    """Fail closed: accept only a plain in-memory SQLite URL while testing.

    Anything else is rejected: other database engines, SQLite files, a host,
    a username or password, and any query options (for example ?uri=true or
    ?mode=...), because options can change where SQLite actually stores data.
    """
    try:
        parsed = make_url(url)
    except Exception:
        # "from None" stops Python from attaching the original error,
        # which could echo the URL (and any password) in the traceback.
        raise RuntimeError(TEST_DATABASE_ERROR) from None

    is_safe = (
        parsed.drivername in APPROVED_TEST_DRIVERS
        and parsed.database in APPROVED_TEST_DATABASES
        and not parsed.query
        and parsed.host is None
        and parsed.port is None
        and parsed.username is None
        and parsed.password is None
    )
    if not is_safe:
        raise RuntimeError(TEST_DATABASE_ERROR)
