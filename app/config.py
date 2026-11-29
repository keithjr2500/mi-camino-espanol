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


class Config:
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-not-secret")
    # Keep non-ASCII characters (like ñ and á) readable in JSON responses.
    JSON_AS_ASCII = False


def check_database_url(url, allow_test_database=False):
    """Raise a clear error if DATABASE_URL is missing or points at the wrong database."""
    if not url:
        raise RuntimeError(
            "DATABASE_URL is not set. Copy .env.example to .env and fill in your connection details."
        )
    if allow_test_database:
        return
    database_name = make_url(url).database
    if database_name != EXPECTED_DATABASE_NAME:
        raise RuntimeError(
            f"DATABASE_URL points at '{database_name}', but this app only uses the "
            f"'{EXPECTED_DATABASE_NAME}' database. Refusing to continue so other databases stay untouched."
        )
