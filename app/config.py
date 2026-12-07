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


def env_flag(name, default):
    """Read an on/off environment variable strictly.

    Unset means `default`. Only true/false, 1/0, yes/no and on/off (any case)
    are accepted; anything else stops the app at startup, so a typo can never
    silently turn a safety switch the wrong way.
    """
    value = os.environ.get(name)
    if value is None:
        return default
    normalized = value.strip().lower()
    if normalized in ("1", "true", "yes", "on"):
        return True
    if normalized in ("0", "false", "no", "off"):
        return False
    raise RuntimeError(f"{name} must be true or false.")


class Config:
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-not-secret")
    # Keep non-ASCII characters (like ñ and á) readable in JSON responses.
    JSON_AS_ASCII = False

    # Amazon Polly on/off switch. On by default, so local WSL development keeps
    # working. The Docker stack sets POLLY_SYNTHESIS_ENABLED=false: then
    # /api/generate answers 503 before any AWS client is created, so no paid
    # request is possible there, whatever credentials might be present.
    POLLY_SYNTHESIS_ENABLED = env_flag("POLLY_SYNTHESIS_ENABLED", default=True)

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


# --- Amazon Polly pronunciation (Decision B; Phase 4 decisions D4/D5) ---------
# Only non-secret settings live here. AWS credentials are NEVER configured in
# this project: boto3 finds them through its standard credential provider
# chain (for example AWS_PROFILE or temporary credentials in WSL).
POLLY_REGION = "us-east-1"
POLLY_ENGINE = "neural"
POLLY_OUTPUT_FORMAT = "mp3"
POLLY_TEXT_TYPE = "text"  # plain text only; SSML and lexicons are out of scope
POLLY_AUDIO_CONTENT_TYPE = "audio/mpeg"
POLLY_DEFAULT_VOICE = "Lupe"  # es-US neural voice verified in the Day 2 lab
POLLY_ALLOWED_VOICES = ("Lupe",)
POLLY_ALLOWED_ENGINES = ("neural",)

# Per-attempt limits, not a guaranteed total deadline: with 2 attempts, each
# with a 2 s connect and a 5 s read timeout (the read timeout applies to each
# socket read, not the whole download), plus retry back-off, one request can
# take noticeably longer than 7 seconds in the worst case.
POLLY_CONNECT_TIMEOUT_SECONDS = 2
POLLY_READ_TIMEOUT_SECONDS = 5
POLLY_MAX_ATTEMPTS = 2  # total attempts, including the first one

# Longest text that may be sent to Polly (counted in characters, like Python).
MAX_SPEECH_TEXT_LENGTH = 120
# Largest MP3 accepted from Polly. 120 characters of speech is far smaller
# (a few tens of kilobytes), so hitting this means something is wrong.
MAX_AUDIO_BYTES = 1_000_000
# Largest request body POST /api/generate will read. A valid request is under
# 1 KB even if every character is JSON-escaped. Other routes are unaffected.
MAX_GENERATE_BODY_BYTES = 4096
# PostgreSQL INTEGER maximum; larger ids cannot exist and would fail to bind.
MAX_DATABASE_ID = 2_147_483_647

# Number of records returned by GET /api/history (the challenge uses 20).
HISTORY_LIMIT = 20
