# Mi Camino Español — React frontend

A React + TypeScript frontend built with Vite. It runs alongside the original
Flask HTML interface and uses the same Flask JSON API (`/api/...`); it has
no backend logic of its own.

> **Status:** read-only vocabulary display. The page lists vocabulary from the
> Flask API and filters it by lesson. Creating vocabulary and pronunciation
> (Amazon Polly) are later steps.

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

Start Flask first (`python run.py` in the project root, on `127.0.0.1:5000`).
`src/api/client.ts` is the only module that calls the API. It:

- sends `GET` requests only (`/api/lessons`, `/api/vocabulary`)
- checks every response at runtime (`src/api/validation.ts`) and rejects the
  whole response if any record does not match the expected shape
- shows its own fixed error messages and never displays the server's error text
- cancels a request when it is no longer needed (lesson changed, page closed)

**Known limitation:** there is no request timeout yet. If Flask accepts the
connection but never answers, the page keeps showing "Loading..." until you
change lesson or reload.

## Source layout

| Path | Purpose |
|---|---|
| `src/api/` | API client, response types, runtime validation, error type |
| `src/hooks/useApiRequest.ts` | Loading, success and error state, retry and cancellation |
| `src/components/` | `LessonSelector`, `VocabularyList`, `VocabularyCard`, `StatusMessage` |
| `src/test/` | Test setup (blocks live HTTP) and test helpers |

## Dependencies

Direct dependencies are pinned to exact versions in `package.json`, and
`package-lock.json` is committed. Use `npm ci` for a reproducible install.

`@types/node` is pinned to the Node 22 line to match the Node 22 runtime.

## Security

- Never put AWS credentials, database credentials or any other secret in
  frontend code or in `VITE_*` variables. Vite copies `VITE_*` values into the
  JavaScript bundle that every browser downloads.
- `.env` and `.env.*` files are ignored by Git (except `.env.example`), along with
  `node_modules/` and `dist/`.
