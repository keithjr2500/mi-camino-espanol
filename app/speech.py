"""Amazon Polly speech synthesis, isolated from the rest of the app (PLAN H4).

Only this module talks to AWS. It:

* creates the boto3 Polly client lazily, on the first synthesis request, so
  importing the app or running any other route never touches AWS;
* uses boto3's standard credential provider chain (no credentials in code,
  config, .env files or the frontend);
* sets connect/read timeouts and a bounded number of attempts;
* always closes the audio stream and caps how much audio it reads;
* turns every AWS failure into a SpeechError with a fixed, safe message.
  Raw AWS error text is never returned to the browser or written to the log.
"""

import logging
import threading

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from flask import current_app, has_app_context

from .config import (
    MAX_AUDIO_BYTES,
    MAX_SPEECH_TEXT_LENGTH,
    POLLY_ALLOWED_VOICES,
    POLLY_AUDIO_CONTENT_TYPE,
    POLLY_CONNECT_TIMEOUT_SECONDS,
    POLLY_ENGINE,
    POLLY_MAX_ATTEMPTS,
    POLLY_OUTPUT_FORMAT,
    POLLY_READ_TIMEOUT_SECONDS,
    POLLY_REGION,
    POLLY_TEXT_TYPE,
)

logger = logging.getLogger(__name__)

# Fixed messages shown to the user. They never include AWS details.
UNAVAILABLE_MESSAGE = "Pronunciation is temporarily unavailable. Please try again later."
UPSTREAM_MESSAGE = "The pronunciation service could not create audio for this text."

# AWS error codes that mean "not available right now": credentials missing,
# expired or not allowed, throttling, or a temporary Polly failure.
UNAVAILABLE_ERROR_CODES = {
    "AccessDeniedException",
    "ExpiredToken",
    "ExpiredTokenException",
    "InvalidClientTokenId",
    "RequestExpired",
    "ServiceFailureException",
    "ServiceUnavailable",
    "ServiceUnavailableException",
    "ThrottlingException",
    "UnrecognizedClientException",
}


class SpeechError(Exception):
    """A synthesis failure, with the HTTP status and safe message to return."""

    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.public_message = message


# Timeouts apply per connection attempt and per socket read. They limit each
# attempt but do not guarantee a total deadline for the whole request.
CLIENT_CONFIG = Config(
    region_name=POLLY_REGION,
    connect_timeout=POLLY_CONNECT_TIMEOUT_SECONDS,
    read_timeout=POLLY_READ_TIMEOUT_SECONDS,
    retries={"mode": "standard", "total_max_attempts": POLLY_MAX_ATTEMPTS},
)

_client = None
_client_lock = threading.Lock()


REAL_CLIENT_BLOCKED_MESSAGE = (
    "Testing is enabled, so creating a real Amazon Polly client is refused. "
    "Tests must replace app.speech.get_polly_client with a stub."
)


def _create_client():
    # Fail closed, like the database guard: automated tests run with TESTING on
    # and must never reach AWS (no cost, no credentials, no network).
    if has_app_context() and current_app.config.get("TESTING"):
        raise RuntimeError(REAL_CLIENT_BLOCKED_MESSAGE)
    # boto3 looks for credentials here, through its standard provider chain.
    return boto3.client("polly", config=CLIENT_CONFIG)


def synthesis_enabled():
    """False when POLLY_SYNTHESIS_ENABLED turned synthesis off (for example in Docker)."""
    # Outside an app context there is no configuration to read, so stay off.
    return has_app_context() and bool(current_app.config.get("POLLY_SYNTHESIS_ENABLED", False))


def get_polly_client():
    """Return the shared Polly client, creating it on first use."""
    global _client
    if _client is None:
        with _client_lock:
            if _client is None:
                _client = _create_client()
    return _client


def synthesize_speech(text, voice_id):
    """Return MP3 bytes for already-validated text, or raise SpeechError.

    The checks below repeat the request validation on purpose (defense in
    depth): nothing outside the allowlists can reach Polly even if a caller
    forgets to validate.
    """
    if voice_id not in POLLY_ALLOWED_VOICES:
        raise ValueError("Voice is not on the allowlist.")
    if not isinstance(text, str) or not text.strip() or len(text) > MAX_SPEECH_TEXT_LENGTH:
        raise ValueError("Text must be validated before synthesis.")
    if not synthesis_enabled():
        # Checked before the client exists: nothing below can reach AWS.
        logger.warning("Polly synthesis is disabled by configuration.")
        raise SpeechError(503, UNAVAILABLE_MESSAGE)

    try:
        response = get_polly_client().synthesize_speech(
            Engine=POLLY_ENGINE,
            OutputFormat=POLLY_OUTPUT_FORMAT,
            Text=text,
            TextType=POLLY_TEXT_TYPE,
            VoiceId=voice_id,
        )
    except ClientError as error:
        raise _client_error(error) from None
    except BotoCoreError as error:
        # Missing credentials, connection failures and timeouts.
        logger.warning("Polly request failed: %s", type(error).__name__)
        raise SpeechError(503, UNAVAILABLE_MESSAGE) from None

    return _read_audio(response)


def _client_error(error):
    code = error.response.get("Error", {}).get("Code", "Unknown")
    status = error.response.get("ResponseMetadata", {}).get("HTTPStatusCode") or 0
    # Log only the error code, never the message (it can include account details).
    logger.warning("Polly returned an error: %s", code)
    if code in UNAVAILABLE_ERROR_CODES or status >= 500:
        return SpeechError(503, UNAVAILABLE_MESSAGE)
    return SpeechError(502, UPSTREAM_MESSAGE)


def _read_audio(response):
    """Read at most MAX_AUDIO_BYTES from the stream and always close it."""
    stream = response.get("AudioStream")
    if stream is None:
        logger.warning("Polly response had no audio stream.")
        raise SpeechError(502, UPSTREAM_MESSAGE)

    try:
        if response.get("ContentType") != POLLY_AUDIO_CONTENT_TYPE:
            logger.warning("Polly returned an unexpected content type.")
            raise SpeechError(502, UPSTREAM_MESSAGE)
        # Read one byte more than allowed, so oversized audio is detected
        # without ever loading an unbounded amount into memory.
        audio = stream.read(MAX_AUDIO_BYTES + 1)
    except SpeechError:
        raise
    except BotoCoreError as error:
        logger.warning("Reading Polly audio failed: %s", type(error).__name__)
        raise SpeechError(503, UNAVAILABLE_MESSAGE) from None
    except Exception as error:
        logger.warning("Reading Polly audio failed: %s", type(error).__name__)
        raise SpeechError(502, UPSTREAM_MESSAGE) from None
    finally:
        stream.close()

    if not audio:
        logger.warning("Polly returned empty audio.")
        raise SpeechError(502, UPSTREAM_MESSAGE)
    if len(audio) > MAX_AUDIO_BYTES:
        logger.warning("Polly audio exceeded the %d-byte limit.", MAX_AUDIO_BYTES)
        raise SpeechError(502, UPSTREAM_MESSAGE)
    return audio
