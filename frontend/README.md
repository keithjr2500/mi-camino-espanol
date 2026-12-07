# Mi Camino Español — React frontend

A React + TypeScript frontend built with Vite. It runs alongside the original
Flask HTML interface and will use the same Flask JSON API (`/api/...`); it has
no backend logic of its own.

> **Status:** engineered scaffold. The page still shows the generated Vite demo.
> Vocabulary display and lesson selection are the next step.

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
