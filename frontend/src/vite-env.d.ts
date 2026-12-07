// Public, non-secret build-time settings read through import.meta.env.
// Vite copies VITE_* values into the JavaScript bundle that every browser
// downloads, so never put credentials in them.
interface ImportMetaEnv {
  // Where the Flask API lives. Unset: http://127.0.0.1:5000 (local development).
  // Empty: same origin, so requests go to /api on the page's own address
  // (the Docker build, where Nginx forwards /api/ to Flask).
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
