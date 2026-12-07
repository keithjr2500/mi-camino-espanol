# React frontend image: build with Node, serve with Nginx.
# Base images pinned by tag AND digest.

# ---- Stage 1: build the production assets ---------------------------------
# Debian (glibc), like the machine that wrote package-lock.json, so npm ci
# installs the same platform-specific build tools (Rolldown, Oxlint).
FROM node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS build

WORKDIR /app

# Exact versions from the lockfile; fails if package.json and the lock differ.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Public, non-secret setting. Explicitly EMPTY (not unset): the app then calls
# /api on its own origin, and Nginx forwards those requests to Flask.
ENV VITE_API_BASE_URL=""

# Type-check (tsc -b) and build into dist/.
RUN npm run build

# ---- Stage 2: serve the built files ---------------------------------------
# Only dist/ and the Nginx config are copied: no Node, source, node_modules or
# build tools end up in the final image.
FROM nginx:1.30.8-alpine3.24@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
