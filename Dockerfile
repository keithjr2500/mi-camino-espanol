# Flask API image for Mi Camino Español (Docker Compose services "api" and "seed").
#
# Base image pinned by tag AND digest, so a rebuild uses exactly this image.
# python:3.14.10-slim-trixie (Debian 13), matching the project's Python 3.14.
FROM python:3.14.10-slim-trixie@sha256:f57c4c23b985d95deea5bc5249e2f9c8a512b4cc9d5d3fd31900cbd2f5f0a604

# No .pyc files (the container filesystem is read-only), unbuffered logs,
# no pip cache or version check in the image.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# A dedicated unprivileged user; the app never runs as root.
RUN groupadd --system app \
 && useradd --system --gid app --home-dir /app --no-create-home --shell /usr/sbin/nologin app

# Dependencies first, so code changes do not reinstall them.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Only the application code (see .dockerignore). Owned by root and read-only
# for the app user, so a compromised process cannot change its own code.
COPY app ./app
COPY seed.py seed_data.py create_audio_table.py ./

USER app
EXPOSE 5000

# Gunicorn is the production WSGI server (Flask's built-in server is for
# development only). "app:create_app()" calls the application factory once
# per worker; each worker runs the same database guard. Debug is never on.
# --worker-tmp-dir /dev/shm: worker heartbeat files live in memory, so the
# root filesystem can stay read-only.
CMD ["gunicorn", \
     "--bind", "0.0.0.0:5000", \
     "--workers", "2", \
     "--timeout", "30", \
     "--worker-tmp-dir", "/dev/shm", \
     "--access-logfile", "-", \
     "app:create_app()"]
