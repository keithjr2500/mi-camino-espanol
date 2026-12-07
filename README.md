# Mi Camino Español

A beginner A1–A2 Spanish learning app with a **Flask JSON API**, a **PostgreSQL** database and a lightweight **HTML/CSS/vanilla JavaScript** frontend. A separate **React + TypeScript (Vite)** frontend in `frontend/` is being added alongside it and uses the same Flask API.

Learners can browse 12 lessons, study vocabulary flashcards, take a balanced daily 10-question test, review missed answers and track lesson accuracy against an 80% target. A **Manage** page shows full CRUD for lessons, vocabulary and questions.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3, Flask, Flask-SQLAlchemy |
| Database | PostgreSQL (database `spanish_learning`), Psycopg 3 driver |
| Frontend | Jinja2 templates, CSS, vanilla JavaScript (Fetch API) |
| React frontend | React 19, TypeScript 7, Vite 8 (`frontend/`, in progress) |
| Tests | Python `unittest` (standard library) |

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
├── tests/test_grading.py  # unit tests for grading
├── seed.py                # creates tables and loads starter content
├── seed_data.py           # original A1–A2 lessons, vocabulary and questions
├── run.py                 # starts the development server
├── requirements.txt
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

## React frontend (optional, in progress)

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
```

The grading tests need no database or running server.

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

Error responses are JSON: `{"error": "...", "details": {...}}`.

| Status | Meaning |
|---|---|
| 400 | Invalid JSON or validation failure |
| 404 | Record or route not found |
| 405 | Method not allowed |
| 409 | Conflict (e.g. duplicate lesson title) |
| 500 | Database error (e.g. tables not created yet) |
| 503 | Database unavailable |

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
```

Each answer is stored as its own row in `attempts`; progress is calculated from those rows every time `/api/progress` is called.

## Non-goals (current version)

No authentication, multiple users, AI grading, speech recognition, Docker or cloud deployment. The React frontend does not replace the existing HTML pages.
