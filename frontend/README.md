# Mi Camino Español — React frontend

A React + TypeScript frontend built with Vite. It runs alongside the original
Flask HTML interface and uses the same Flask JSON API (`/api/...`); it has
no backend logic of its own.

> **Status:** lists vocabulary from the Flask API, filters it by lesson, adds
> new words (saved in PostgreSQL through Flask) and plays Spanish
> pronunciations created by Amazon Polly through Flask, with a history and
> statistics panel.
>
> **Verification status:** automated tests use fake responses only (173
> tests after Week 3 Day 4 AM, previously 161; no network). The request
> timeout is covered by automated tests only; no manual browser check of it
> has been recorded yet. Pronunciation was also verified live against Amazon
> Polly through Flask in the WSL setup (8 Lupe generations saved in
> `audio_generations`). In the Docker stack Polly is disabled on purpose, so
> Listen shows "temporarily unavailable" there.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0` (verified with Node 22.22.1)
- npm (verified with npm 9.2.0)

In WSL, run npm from the Linux shell (`which npm` should print `/usr/bin/npm`).
Do not run the Windows npm in this folder: it installs Windows-only native
binaries into `node_modules`.

## Commands

Run these from the `frontend/` directory:

```bash
npm ci          # install the exact versions recorded in package-lock.json
npm run dev     # dev server at http://127.0.0.1:5173
npm run build   # type-check (tsc -b) and build into dist/
npm run lint    # Oxlint
npm test        # Vitest unit and component tests (no network, mock data only)
npm run preview # serve dist/ locally
```

## Development server

`vite.config.ts` fixes the dev server to:

| Setting | Value | Why |
|---|---|---|
| `host` | `127.0.0.1` | Loopback only, so the server is not reachable from other machines |
| `port` | `5173` | Must match `CORS_APPROVED_ORIGINS` in `app/config.py` |
| `strictPort` | `true` | Fails if 5173 is busy, instead of moving to a port CORS would reject |

Open <http://127.0.0.1:5173> or <http://localhost:5173>. The Flask CORS
configuration approves both origins.

## Talking to Flask

### API address (`VITE_API_BASE_URL`)

`src/api/config.ts` decides where API calls go, from `VITE_API_BASE_URL` at
build time:

| Value | API calls go to | Used by |
|---|---|---|
| not set | `http://127.0.0.1:5000` | `npm run dev` (default, unchanged) |
| empty (`""`) | `/api/...` on the same site | Docker image (Nginx proxies `/api/` to Flask) |
| `http(s)://host[:port]` | that origin (trailing `/` removed) | any other build |

Any other value (a path, a query string, another scheme) makes the app stop
with a clear error instead of calling an unexpected address. It is only an
address: never a secret. Network error messages name where the app tried to
connect (`this site (/api)` in Docker).

### Docker image

`frontend/Dockerfile` is multi-stage. A pinned Node 22 stage runs `npm ci`
and `npm run build` with `VITE_API_BASE_URL=""`; the final pinned Nginx stage
contains only `dist/` and `nginx.conf` (`/api/` proxy, SPA fallback, security
headers). `frontend/.dockerignore` is an allowlist, so `node_modules`, `dist`
and `.env*` files never enter the build. Build and run it with the root
`compose.yaml` (see the main README); the app is then at
<http://127.0.0.1:8080>.

### Development

Start Flask first (`python run.py` in the project root, on `127.0.0.1:5000`).
`src/api/client.ts` is the only module that calls the API. It:

- reads with `GET` (`/api/lessons`, `/api/vocabulary`, `/api/history`,
  `/api/stats`), creates a word with one `POST /api/vocabulary` and asks for a
  pronunciation with one `POST /api/generate`; a failed `POST` is never retried
  automatically (a retry could save a word twice or pay for audio twice)
- checks every response at runtime (`src/api/validation.ts`) and rejects the
  whole response if any record does not match the expected shape
- shows its own fixed error messages and never displays the server's error text
- cancels a request when it is no longer needed (lesson changed, page closed)
- stops waiting for any request after 30 seconds (see
  [Request timeout](#request-timeout))

The "Add a word" form (`src/components/VocabularyForm.tsx`) checks the same
rules as Flask before sending (`src/forms/vocabularyForm.ts`), blocks a second
submit while one is pending, keeps your entries if saving fails, and refreshes
the list without changing the lesson filter. If the new word belongs to a
different lesson than the one shown, a message says so.

### Pronunciation

Each vocabulary card has a **Listen** button. It sends
`{"vocabularyId": <id>, "voiceId": "Lupe"}`, so Flask reads the stored word
and calls Amazon Polly; the browser never talks to AWS.

- Only one pronunciation request runs at a time: while it is pending, every
  Listen button is disabled. Changing the lesson filter starts no new request.
- Every request has an id and an AbortController. An answer is used only if
  its request is still current; leaving the page aborts the request. Aborting
  only stops the browser from waiting: Flask and Polly may still finish (and
  AWS may still charge).
- The response is checked before use: valid Base64, decoded length equal to
  `size`, `contentType` `audio/mpeg`, an allowed voice and a valid id.
- `AudioPlayer` (`src/components/AudioPlayer.tsx`) offers play/pause, progress,
  current time, duration and an MP3 download. It removes its event listeners
  and revokes its Blob URLs when it is removed or the audio changes, and shows
  a message if the browser refuses to play.
- Errors use fixed messages; server and AWS error text is never shown.
- History and statistics refresh after each new pronunciation. If they fail,
  only their own section shows an error.

### Request timeout

Added on Week 3 Day 4 AM (commit `ac30b3d`). Before it, a Flask server that
accepted the connection but never answered left the page on "Loading...", the
form locked on "Saving..." and every Listen button disabled until a reload.

`requestJson()` in `src/api/client.ts` now waits at most `REQUEST_TIMEOUT_MS`
(30 000 ms) for each request, including reading the response body. The
original request steps live unchanged in `sendRequest()`.

- **Timeout:** after 30 seconds the request fails with a `network` error:
  "The API at ... did not respond within 30 seconds, so the browser stopped
  waiting." Loading sections show **Try again**, the form unlocks and keeps
  your entries, and the Listen buttons are enabled again.
- **Cancellation is not a timeout:** when the page cancels a request on purpose
  (lesson changed, page closed), the abort is passed through silently and no
  error is shown. A signal that is already aborted sends no request at all.
- **Cleanup:** the timer and the abort listener are removed when a request ends
  for any reason (success, error, cancellation or timeout).
- **No automatic retries**, for GET or POST.
- **Uncertain outcome:** a timeout only stops the browser waiting. Flask may
  still finish the request, so a timed-out "Add word" may still have saved the
  word, and a timed-out Listen may still have created paid Polly audio and a
  history record. The messages say so: "The word may already have been saved,
  so check the list before trying again" and "The audio may still have been
  created on the server."
- 30 seconds is a waiting policy for the page, not a proven upper bound on how
  long Polly, Gunicorn or Nginx may take.

**Known limitations:**

- The timeout relies on the browser aborting `fetch()` and its body read when
  the signal aborts, as browsers do. A fetch implementation that ignored its
  signal could still hang.
- In Docker, Nginx has `proxy_read_timeout 30s`. This is a read inactivity
  timeout (no data from Gunicorn for 30 seconds between two reads), not an
  absolute deadline for the request. If Nginx answers first, the page
  receives an HTTP 504 and shows the generic
  "server had a problem" message, which does **not** include the "may already
  have been saved / created" warning.
- After a timed-out pronunciation the history panel is not refreshed; reload
  to see a generation that finished on the server.

## Source layout

| Path | Purpose |
|---|---|
| `src/api/` | API client, API address (`config.ts`), response types, runtime validation, error type |
| `src/hooks/useApiRequest.ts` | Loading, success and error state, retry and cancellation |
| `src/components/` | `LessonSelector`, `VocabularyForm`, `VocabularyList`, `VocabularyCard`, `StatusMessage`, `AudioPlayer`, `PronunciationPanel`, `GenerationHistory` |
| `src/hooks/usePronunciation.ts` | One-at-a-time pronunciation requests with cancellation and stale-answer protection |
| `src/audio/pronunciation.ts` | Safe pronunciation error messages and time formatting |
| `src/forms/vocabularyForm.ts` | Form rules (mirroring Flask), request building and safe error messages |
| `src/test/` | Test setup (blocks live HTTP, fakes Blob URLs and audio playback) and test helpers |

## Dependencies

Direct dependencies are pinned to exact versions in `package.json`, and
`package-lock.json` is committed. Use `npm ci` for a reproducible install.

`@types/node` is pinned to the Node 22 line to match the Node 22 runtime.

## Security

- Never put AWS credentials, database credentials or any other secret in
  frontend code or in `VITE_*` variables. Vite copies `VITE_*` values into the
  JavaScript bundle that every browser downloads.
- `.env` and `.env.*` files are ignored by Git (except `.env.example` and
  `.env.docker.example`), along with `node_modules/` and `dist/`.
- The built Docker image was scanned layer by layer: no credentials, no `.env`
  files and no `node_modules`.
