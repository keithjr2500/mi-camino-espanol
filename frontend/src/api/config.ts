// Works out the Flask API address from the public build setting VITE_API_BASE_URL.

// Local development: Vite on 127.0.0.1:5173 calls Flask on 127.0.0.1:5000
// (allowed by Flask's restricted CORS settings).
export const LOCAL_API_BASE_URL = 'http://127.0.0.1:5000'

// An http(s) origin only: scheme and host[:port], no path, no spaces.
const ORIGIN_PATTERN = /^https?:\/\/[^\s/?#]+$/

// undefined (not set)  -> LOCAL_API_BASE_URL
// '' (set, but empty)  -> '' : same origin, requests go to "/api/..."
// 'http://host:port'   -> that origin (a trailing "/" is removed)
// anything else        -> an error, so a typo cannot send requests elsewhere
export function resolveApiBaseUrl(configured: string | undefined): string {
  if (configured === undefined) {
    return LOCAL_API_BASE_URL
  }
  const value = configured.trim().replace(/\/+$/, '')
  if (value === '') {
    return ''
  }
  if (!ORIGIN_PATTERN.test(value)) {
    throw new Error(
      'VITE_API_BASE_URL must be empty or an http(s) origin such as http://127.0.0.1:5000.',
    )
  }
  return value
}

// How error messages name the API location.
export function describeApiLocation(baseUrl: string): string {
  return baseUrl === '' ? 'this site (/api)' : baseUrl
}
