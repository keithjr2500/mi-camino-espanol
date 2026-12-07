# Mi Camino Español

A beginner A1–A2 Spanish learning app with a **Flask JSON API**, a **PostgreSQL** database and a lightweight **HTML/CSS/vanilla JavaScript** frontend. A separate **React + TypeScript (Vite)** frontend in `frontend/` uses the same Flask API and can play Spanish pronunciations created by **Amazon Polly**. The whole app can also run as an isolated local **Docker Compose** stack (see [Docker Compose](#docker-compose-local-isolated-stack)).

Learners can browse 12 lessons, study vocabulary flashcards, take a balanced daily 10-question test, review missed answers and track lesson accuracy against an 80% target. A **Manage** page shows full CRUD for lessons, vocabulary and questions.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3, Flask, Flask-SQLAlchemy |
| Database | PostgreSQL (database `spanish_learning`), Psycopg 3 driver |
| Frontend | Jinja2 templates, CSS, vanilla JavaScript (Fetch API) |
| React frontend | React 19, TypeScript 7, Vite 8 (`frontend/`) |
| Speech | Amazon Polly through boto3 (Flask only) |
| Containers | Docker Compose: Gunicorn, Nginx, PostgreSQL 18 |
| Tests | Python `unittest` (standard library); Vitest for the React frontend |

## Project structure

```
mi-camino-espanol/
├── app/
│   ├── __init__.py        # create_app(): builds Flask app, registers blueprints
│   ├── config.py          # reads DATABASE_URL etc. from environment / .env
│   ├── models.py          # SQLAlchemy models: Lesson, Vocabulary, Question, Attempt
│   ├── validation.py      # request validation for create/update
│   ├── grading.py         # answer normalization and matching (unit tested)
│   ├── api.py             # JSON API blueprint, mounted at /api
│   ├── pages.py           # HTML page blueprint (/, /lessons, /practice, ...)
│   ├── templates/         # Jinja2 templates (base layout + one per page)
│   └── static/
│       ├── css/styles.css # green / cream / neutral theme, responsive layout
│       └── js/            # api.js (shared fetch helper) + one script per page
├── frontend/              # React + TypeScript + Vite frontend (see frontend/README.md)
├── tests/                 # unittest: grading, API, CORS, DB safety, speech, Docker
├── seed.py                # creates tables and loads starter content
├── seed_data.py           # original A1–A2 lessons, vocabulary and questions
├── create_audio_table.py  # creates only audio_generations in an existing database
├── run.py                 # starts the development server
├── requirements.txt
├── Dockerfile             # API image (Gunicorn + Flask), also runs seed.py
├── .dockerignore          # allowlist build context for the API image
├── compose.yaml           # db + seed + api + web, loopback-only
├── .env.docker.example    # placeholder Docker settings (copy to .env.docker)
├── .env.example
└── .gitignore
```

## Setup

1. **Create a virtual environment and install dependencies**

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Create the dedicated database** (a new, empty database — no existing database is modified)

   ```bash
   createdb spanish_learning
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   # edit .env and set DATABASE_URL for your PostgreSQL user
   ```

   The app refuses to start if `DATABASE_URL` points to any database other than `spanish_learning`.

4. **Create tables and seed starter content**

   ```bash
   python seed.py
   ```

   Running it again is safe: it creates missing tables only and skips seeding if lessons already exist. It never drops tables or deletes data.

5. **Run the app**

   ```bash
   python run.py
   ```

   Open <http://127.0.0.1:5000>.

## React frontend (development server)

The React frontend runs as a second, separate dev server. The Flask HTML interface above keeps working unchanged.

```bash
cd frontend
npm ci        # install the exact locked versions (Node ^20.19.0 or >=22.12.0)
npm run dev   # http://127.0.0.1:5173
```

The Vite dev server binds to `127.0.0.1` only and must use port 5173 (`strictPort`), because Flask's restricted CORS configuration (`app/config.py`) approves only `http://localhost:5173` and `http://127.0.0.1:5173`. Never put credentials in frontend code or `VITE_*` variables. See [`frontend/README.md`](frontend/README.md) for details.

## Running the tests

```bash
python -m unittest discover tests -v
cd frontend && npm test
```

Current totals (after the Week 3 Day 4 AM refactors, commit `ac30b3d`):
**95 backend + 173 frontend = 268 tests**. Earlier milestones are kept in
`PLAN.md` section 22 and in the Phase 5 table below.

The grading tests need no database or running server. Pronunciation tests
(`tests/test_speech.py`) never call AWS: Polly is replaced by botocore stubs,
and the app refuses to create a real Polly client while `TESTING` is on.

## Pages (HTML) vs API (JSON)

HTML page routes and JSON API routes are kept separate. Page routes only render templates; each page's JavaScript then loads real data from the API with `fetch()`.

| Page | URL |
|---|---|
| Dashboard | `/` |
| Lessons | `/lessons` |
| Flashcards | `/flashcards` (optional `?lesson_id=3`) |
| Daily test | `/practice` |
| Review missed answers | `/review` |
| Progress | `/progress` |
| Manage content (CRUD) | `/manage` |

## API reference

All API routes are prefixed with `/api` so they never collide with page URLs (for example, `/lessons` is the page and `/api/lessons` is the data).

| Method | Route | Purpose | Success |
|---|---|---|---|
| GET | `/api/lessons` | List lessons | 200 |
| POST | `/api/lessons` | Create a lesson | 201 |
| GET | `/api/lessons/<id>` | Get one lesson | 200 |
| PUT | `/api/lessons/<id>` | Update a lesson (send only fields to change) | 200 |
| DELETE | `/api/lessons/<id>` | Delete a lesson (cascades) | 200 |
| GET | `/api/vocabulary?lesson_id=` | List vocabulary, optionally by lesson | 200 |
| POST | `/api/vocabulary` | Create a word | 201 |
| GET / PUT / DELETE | `/api/vocabulary/<id>` | Manage one word | 200 |
| GET | `/api/questions?lesson_id=` | List questions **with** answers (management) | 200 |
| POST | `/api/questions` | Create a question | 201 |
| GET / PUT / DELETE | `/api/questions/<id>` | Manage one question | 200 |
| GET | `/api/tests/daily` | 10 balanced questions **without** answers (`?new=true` for a fresh set) | 200 |
| POST | `/api/attempts` | Grade and save an answer | 201 |
| GET | `/api/attempts?status=incorrect&limit=50` | Practice history / missed answers | 200 |
| GET | `/api/progress` | Accuracy per lesson and overall vs 80% target | 200 |
| GET | `/api/options` | Allowed levels, genders and question types (for forms) | 200 |
| POST | `/api/generate` | Create a Spanish pronunciation with Amazon Polly (see below) | 200 |
| GET | `/api/history` | 20 most recent pronunciations, newest first | 200 |
| GET | `/api/stats` | `{"totalGenerations", "mostUsedVoice"}` | 200 |
| GET | `/api/health` | `{"status": "ok"}` after `SELECT 1` (Docker health check); 503 if the database is down | 200 |

Errors produced by the API's JSON error handlers use `{"error": "..."}`, plus
`"details": {...}` for validation failures. Not every HTTP error is JSON:
an HTTP error raised inside a route that has no JSON handler (for example a
403) keeps its status but returns Werkzeug's HTML body, errors on the HTML
pages are HTML, and in Docker errors produced by Nginx itself (for example
502, 504, or 413 for bodies over 64 KB) are Nginx HTML pages. JSON is sent
as UTF-8, so Spanish characters appear as `año`, not `a\u00f1o`
(`app.json.ensure_ascii = False` in `create_app()`; Flask 3 ignores the old
`JSON_AS_ASCII` setting).

| Status | Meaning |
|---|---|
| 400 | Invalid JSON or validation failure |
| 404 | Record or route not found |
| 405 | Method not allowed |
| 409 | Conflict (e.g. duplicate lesson title) |
| 413 | Request body too large (`/api/generate` only, limit 4 KB) |
| 500 | Database error (e.g. tables not created yet), or any other unexpected error in an `/api` route: fixed body `{"error": "An unexpected server error occurred."}` |
| 502 | Amazon Polly could not create the audio (`/api/generate`) |
| 503 | Database unavailable, or pronunciation temporarily unavailable (credentials, throttling, timeout) |

Unexpected errors are handled by `handle_unexpected_error()` in `app/api.py`
(the API blueprint only). It rolls back the database session (a failed
rollback is logged by class name only), keeps the status code of any HTTP
error, and logs one line with the method, route name and exception class
name. It never logs the exception message or a traceback, because they could
contain SQL parameters or a database URL. URLs that match no route never reach
it: their JSON 404/405 come from the app-level handlers in `app/__init__.py`.
HTML pages are not affected.

### Pronunciation (Amazon Polly)

Flask calls Polly with boto3; the browser never talks to AWS and never sees
credentials. boto3 uses its standard credential provider chain (for example
`AWS_PROFILE`); no AWS keys belong in this project, `.env` files or the frontend.
The app identity needs only `polly:SynthesizeSpeech`.

`POST /api/generate` takes **exactly one** of:

```json
{"text": "el año", "voiceId": "Lupe"}
{"vocabularyId": 12, "voiceId": "Lupe"}
```

- `text`: 1-120 characters after trimming. `vocabularyId`: an existing word,
  read only (404 if missing, and Polly is not called).
- `voiceId` is optional (`Lupe` only); `engine` is optional (`neural` only).
  Unknown fields, non-JSON bodies and bodies over 4 KB are rejected.
- Success: `{"id", "audioData" (Base64 MP3), "size", "contentType": "audio/mpeg", "voiceId"}`.
- Settings: us-east-1, Lupe (es-US), neural engine, MP3, plain text. Timeouts:
  2 s connect, 5 s read, standard retry mode with at most 2 attempts. These
  limit each attempt; they do not guarantee a total deadline for a request.
- Only metadata (text, voice, size, time) is saved in `audio_generations`, and
  only after Polly succeeds. MP3 bytes are never stored. If saving fails after a
  successful synthesis, the request fails but Polly may still have charged for it.
- Cost: neural voices cost $16 per million characters (outside the free tier),
  so one 120-character request costs at most about $0.002.
- CORS is not authentication or cost protection: anything that can reach Flask
  (for example a local script) can still call this endpoint. Keep Flask on
  `127.0.0.1` and consider an AWS budget alert.

**Create the table once** (only `audio_generations`; existing tables are not
touched). `python create_audio_table.py` checks and changes nothing;
`python create_audio_table.py --apply` creates the table.

### Example requests

```bash
# Create a lesson
curl -X POST http://127.0.0.1:5000/api/lessons \
  -H "Content-Type: application/json" \
  -d '{"title": "Numbers", "level": "A1", "description": "Count from 1 to 100."}'

# Get today's test (no answers included)
curl http://127.0.0.1:5000/api/tests/daily

# Submit an answer
curl -X POST http://127.0.0.1:5000/api/attempts \
  -H "Content-Type: application/json" \
  -d '{"question_id": 1, "answer": "buenos dias"}'
```

## How answers are graded

All grading lives in `app/grading.py`:

1. Capitalization, extra spaces and punctuation (`¿ ? ¡ ! . ,`) are ignored.
2. The main answer and any accepted alternatives are all valid.
3. If the only difference is accent marks (á é í ó ú ü), the answer is accepted with an accent reminder.
4. `ñ` is never treated as `n` (`año` ≠ `ano`), and word boundaries matter (`porque` ≠ `por qué`).

## Data model

```
lessons 1 ──< vocabulary
lessons 1 ──< questions 1 ──< attempts
audio_generations   (pronunciation history, standalone)
```

Each answer is stored as its own row in `attempts`; progress is calculated from those rows every time `/api/progress` is called.

## Non-goals (current version)

No authentication, multiple users, AI grading, speech recognition or cloud deployment. The Docker Compose stack is for local use only. The React frontend does not replace the existing HTML pages.

## Docker Compose (local, isolated stack)

The whole app (React frontend, Flask API and PostgreSQL) can run in Docker
with one command. The stack is **separate** from the WSL/host setup above: it
has its own PostgreSQL database in a Docker volume, starts from the seed data,
and never reads or changes the host `spanish_learning` database.

### Architecture

```mermaid
flowchart LR
    browser["Browser on this machine"] -->|"http://127.0.0.1:8080"| web
    subgraph compose["Compose project: mi-camino-espanol"]
        subgraph fe["network: frontend"]
            web["web<br/>Nginx: React files + /api/ proxy"]
        end
        subgraph be["network: backend (internal, no internet)"]
            api["api<br/>Gunicorn + Flask"]
            seed["seed (one-time)<br/>python seed.py"]
            db[("db<br/>PostgreSQL 18<br/>volume pgdata")]
        end
        web -->|"/api/* to api:5000"| api
        api --> db
        seed --> db
    end
```

`api` is attached to both networks: `frontend` (so Nginx can reach it) and
`backend` (so it can reach the database). `db` and `seed` are only on
`backend`, which is `internal: true`: containers there have no route to the
internet or the host network.

### Startup order

```mermaid
sequenceDiagram
    participant C as docker compose up
    participant DB as db
    participant S as seed
    participant A as api
    participant W as web
    C->>DB: start
    DB-->>C: healthy (pg_isready)
    C->>S: run python seed.py
    S->>DB: create missing tables, seed only if lessons is empty
    S-->>C: exited 0
    C->>A: start Gunicorn (2 workers)
    A-->>C: healthy (GET /api/health runs SELECT 1)
    C->>W: start Nginx
    W-->>C: healthy (GET /)
```

Seeding runs once, in its own container, before the API starts. Gunicorn
workers never seed, so two workers cannot insert the same data twice.

### Services

| Service | Image | Role | Host port |
|---|---|---|---|
| `web` | `mi-camino-espanol-web:local` (built from `frontend/Dockerfile`) | Serves the built React app and proxies `/api/` to `api:5000` | `127.0.0.1:8080` only |
| `api` | `mi-camino-espanol-api:local` (built from `Dockerfile`) | Gunicorn, 2 workers, debug off, non-root user `app`, read-only root filesystem | none |
| `seed` | same image as `api` | Runs `python seed.py` once, then exits | none |
| `db` | `postgres:18.7-alpine3.24` | Database `spanish_learning`, data in volume `pgdata` | none |

Ports 5000, 5001 and 5432 are **not** published. The Flask HTML pages
(`/`, `/lessons`, ...) still exist inside the `api` container but are not
reachable from the host in this stack; the browser uses the React app on 8080.

### Images and builds

Base images are pinned by tag **and** digest, so a rebuild uses exactly the
same base image:

| Use | Image |
|---|---|
| API runtime | `python:3.14.10-slim-trixie@sha256:f57c4c23b985d95deea5bc5249e2f9c8a512b4cc9d5d3fd31900cbd2f5f0a604` |
| Frontend build stage | `node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb` |
| Frontend runtime | `nginx:1.30.8-alpine3.24@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3` |
| Database | `postgres:18.7-alpine3.24@sha256:0115267ab5a509022df9319c77be365cef335adb71556c75f60f5360ee247e71` |

- **API image** (`Dockerfile`): installs the pinned `requirements.txt`
  (including `gunicorn==27.0.1`), copies only `app/`, `seed.py`,
  `seed_data.py` and `create_audio_table.py`, and runs as the unprivileged
  system user `app`. Command:
  `gunicorn --bind 0.0.0.0:5000 --workers 2 --timeout 30 --worker-tmp-dir /dev/shm --access-logfile - "app:create_app()"`.
  Binding to `0.0.0.0` is needed *inside* the container so Nginx can reach it;
  no host port is published.
- **Frontend image** (`frontend/Dockerfile`), multi-stage: the Node stage runs
  `npm ci` and `npm run build` with `VITE_API_BASE_URL=""`; the final Nginx
  stage contains only the built `dist/` files and `nginx.conf`. Node,
  `node_modules` and the source code are not in the final image.
- **Build contexts** use allowlist `.dockerignore` files (`*` first, then
  only the needed files). `.env*` files, `.venv`, `node_modules`, `.git`,
  `NOTES.md`, tests, database backups and build output never enter a build.

### Nginx and same-origin API calls

`frontend/nginx.conf` serves the React files and forwards every `/api/`
request to `http://api:5000` with the path unchanged. Because the page and the
API share one origin (`http://127.0.0.1:8080`), the browser makes no
cross-origin requests and CORS is not involved. Nginx also sets
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer`, hides its version, limits request bodies to
64 KB and falls back to `index.html` for unknown paths.

The frontend chooses its API address from `VITE_API_BASE_URL` at build time
(`frontend/src/api/config.ts`):

| `VITE_API_BASE_URL` | API calls go to | Used by |
|---|---|---|
| not set | `http://127.0.0.1:5000` | `npm run dev` (local development, unchanged) |
| empty (`""`) | `/api/...` on the same site | Docker image |
| `http(s)://host[:port]` | that origin | any other build |

Any other value stops the app with a clear error. This variable is only an
address: never put a secret in a `VITE_*` variable.

### PostgreSQL persistence

PostgreSQL 18 images keep data in `/var/lib/postgresql/18/docker` and declare
`/var/lib/postgresql` as the volume, so `compose.yaml` mounts the named volume
`pgdata` at `/var/lib/postgresql` (not the older `/var/lib/postgresql/data`).
The data survives `docker compose restart`, `docker compose down` (without
`-v`) and recreating containers.

### Amazon Polly and cost protection in Docker

Pronunciation was verified **live** in the WSL setup: Flask called Polly with
the Lupe neural voice and 8 generation records were saved in the WSL database.
In Docker, Polly is **switched off on purpose**:

- `POLLY_SYNTHESIS_ENABLED=false`: `POST /api/generate` still validates the
  request (400 for bad input, 404 for a missing word), then answers **503**
  "temporarily unavailable" *before* any AWS client is created. No record is
  saved and no paid request is possible.
- `AWS_EC2_METADATA_DISABLED=true`, `AWS_CONFIG_FILE=/dev/null` and
  `AWS_SHARED_CREDENTIALS_FILE=/dev/null`: boto3 could not find credentials
  anyway. This is a second layer, not the main protection.
- No AWS keys, profiles or `~/.aws` mounts are passed to any container, image
  or build argument.

Outside Docker, `POLLY_SYNTHESIS_ENABLED` defaults to `true`, so the WSL
setup works as before. It accepts `true/false`, `1/0`, `yes/no` or `on/off`;
any other value stops the app at startup. Enabling Polly in Docker would need
a deliberate credential decision (for example a least-privilege role allowing
only `polly:SynthesizeSpeech`), which is deferred.

### Environment setup (no secrets in Git)

```bash
cp .env.docker.example .env.docker
chmod 600 .env.docker
# Edit .env.docker: replace the placeholder password in BOTH
# POSTGRES_PASSWORD and DATABASE_URL with one long random value, e.g. from:
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

`.env.docker` is ignored by Git; only `.env.docker.example` (placeholders) is
committed. `DATABASE_URL` must use the host `db` and the database
`spanish_learning`. Do not print `.env.docker` or the output of
`docker compose config`, because both show the password.

### Commands

Run from the project root:

```bash
docker compose build                    # build the api and web images
docker compose up -d --wait             # start; waits until all services are healthy
docker compose ps -a                    # db, api, web healthy; seed "Exited (0)"
docker compose logs -f api              # follow API logs (Ctrl+C to stop following)
docker compose restart                  # restart the containers, data kept
docker compose up -d --force-recreate --wait   # recreate containers, data kept
docker compose down                     # stop and remove containers and networks, data kept
```

Open <http://127.0.0.1:8080>.

> **Warning:** `docker compose down -v` also deletes the `pgdata` volume and
> every word or answer saved in the Docker database. Avoid it unless you
> really want to start over from the seed data. Never use
> `docker system prune` or `docker volume prune` to clean up this project:
> they can delete other projects' data.

Read-only checks:

```bash
curl -s http://127.0.0.1:8080/api/health        # {"status":"ok"}
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "select count(*) from vocabulary"'
```

### Verification results (Phase 5)

Historical record from commit `21beca4` (Day 3 Docker packaging). Test counts
here are the Phase 5 numbers; see [Running the tests](#running-the-tests) for
the current totals.

| Check | Result |
|---|---|
| Backend tests (`python -m unittest discover tests`) | 86 passed |
| Frontend tests (`npm test`) | 161 passed in 10 files |
| `npm run build`, `npm run lint`, `tsc -b` | OK, 0 lint diagnostics |
| `npm audit` / `pip check` | 0 vulnerabilities / no broken requirements |
| Containers | db, api, web healthy; seed exited 0 |
| Through `127.0.0.1:8080` | page 200; `/api/health` ok; 12 lessons; 96 words; history `[]`; stats 0 |
| `/api/generate` in Docker | 503 (synthesis disabled); invalid voice 400; no record created |
| Docker database | 12 lessons / 96 words / 89 questions / 0 attempts / 0 generations |
| Host (WSL) database | unchanged: 12 / 97 / 89 / 0 / 8 (8 Lupe generations) |
| Persistence | a temporary marked word survived `up --force-recreate`; it was then deleted by id and counts returned to 12 / 96 / 89 / 0 / 0 |
| Other Docker projects | containers, volumes and networks unchanged |

### Image security scan

Every layer of both built images (including base layers and any removed
files) was searched for AWS key ids, AWS secret variable names, PostgreSQL
URLs with passwords and private-key headers. Only file paths, categories and
counts were reported, never matched values.

| Classification | API image | Web image |
|---|---|---|
| Non-secret environment variable names (boto3/botocore code and docs) | 52 | 0 |
| Verified dependency documentation or placeholder | 33 | 4 |
| Application-generated match | 0 | 0 |
| Potential credential exposure | 0 | 0 |
| Unresolved | 0 | 0 |

- API image: 24 matches are in botocore/boto3 example files and SQLAlchemy
  docstrings whose SHA-256 matches pip's `RECORD` for the installed wheel
  (`EXAMPLE` key ids, placeholder passwords, one truncated example key). The
  other 9 are in SQLAlchemy `.pyc` files compiled at install time; each is
  byte-identical to compiling its verified `.py` source.
- Web image: 4 matches in `usr/lib/libunistring.so.5.2.1` (binary Unicode
  tables) in an unmodified `nginx` base layer. The file's SHA-1 matches the
  Alpine package database (`libunistring 1.4.2-r0`); each match sits inside a
  207 to 1,492 character run of capitals and digits, not a 20-character token.
- No `.env`, `.git`, `.venv`, `node_modules`, `.aws`, `NOTES.md` or tests in
  either image; image history and environment contain no secrets.

### Troubleshooting

| Problem | What to check |
|---|---|
| `env file .env.docker not found` | Create it from `.env.docker.example` (see above). |
| Port 8080 already in use | `ss -ltnp \| grep 8080`; stop the other program, or change the left side of `127.0.0.1:8080:80` locally. |
| `api` unhealthy or restarting | `docker compose logs api`. The app refuses a `DATABASE_URL` whose database is not `spanish_learning`; the host must be `db`. |
| `seed` exited with an error | `docker compose logs seed`; usually a password mismatch between `POSTGRES_PASSWORD` and `DATABASE_URL`. If the volume was created with an older password, the new one is ignored. |
| Pronunciation says "temporarily unavailable" | Expected in Docker: Polly is disabled. Use the WSL setup for live audio. |
| React page loads but data fails | `curl -s http://127.0.0.1:8080/api/health`; then `docker compose ps` to see whether `api` is healthy. |

### Day 3 challenge mapping

| Requirement | Where |
|---|---|
| Containerize the backend | `Dockerfile` (Gunicorn, non-root, pinned base) |
| Containerize the frontend | `frontend/Dockerfile` (multi-stage Node build to Nginx) |
| Database container with persistence | `db` service + named volume `pgdata` |
| One-command startup with dependencies | `compose.yaml` health checks, `depends_on`, one-time `seed` |
| Frontend talks to backend | Nginx `/api/` proxy, same origin, `VITE_API_BASE_URL=""` |
| Secrets kept out of Git and images | `.env.docker` (ignored), allowlist `.dockerignore`, layer scan |
| Verified working | tests, health checks and the results above |

### Day 4 Explainability Gate: key decisions

| Decision | Why | Trade-off |
|---|---|---|
| Separate Docker database, not a migration of the WSL data | Keeps the real data safe and the stack reproducible | Words added in WSL do not appear in Docker |
| One-time `seed` service | Seeding happens exactly once, before any worker starts | One more service in `compose.yaml` |
| Gunicorn instead of `flask run` | Production WSGI server with multiple workers, debug off | Slightly more configuration |
| Nginx proxy, same origin | No CORS in the container setup, only one published port | Nginx config to maintain |
| Only web published, on `127.0.0.1` | Nothing reachable from the network; db and api hidden | Flask HTML pages not reachable from the host in Docker |
| Internal `backend` network | db and api have no internet route | API cannot call AWS, which also blocks Polly |
| Polly disabled by a flag | Explicit, tested, fails closed before any AWS client exists | No live audio in Docker |
| Digest-pinned base images | Reproducible, tamper-evident builds | Updates must be pinned by hand |
| Read-only filesystem, `cap_drop: ALL`, `no-new-privileges` | Smaller attack surface for api and seed | Writes need an explicit `tmpfs` |

### Limitations and deferred improvements

- No live Polly in Docker; enabling it needs a least-privilege credential
  plan and outbound network access for `api` only.
- No authentication or rate limiting: anyone on this machine can use the API
  through port 8080.
- No HTTPS (local loopback only); no Content-Security-Policy header yet.
- The Nginx master process in `web` runs as root inside the container (the
  standard image; workers run as `nginx`); an unprivileged Nginx image is a
  possible later hardening.
- Base images are pinned and must be updated deliberately for security fixes.
- No database backups for the `pgdata` volume yet.
- The frontend stops waiting for a request after 30 seconds (added Week 3
  Day 4 AM; see `frontend/README.md`). In Docker, Nginx's
  `proxy_read_timeout 30s` is a read inactivity timeout (no data from
  Gunicorn for 30 seconds between two reads), not an absolute request
  deadline. If Nginx answers first with HTTP 504, the page shows the generic
  server-error message without the "may already have been saved / created"
  warning.
- The Docker images have not been rebuilt since the Day 4 AM refactors.
  Rebuilding (`docker compose build`) only creates new images: running
  containers keep the old code until they are recreated, for example with
  `docker compose up -d --force-recreate --wait` (data in `pgdata` is kept).
