import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Loopback only: the dev server is never reachable from other machines.
    host: '127.0.0.1',
    // Must match CORS_APPROVED_ORIGINS in app/config.py.
    port: 5173,
    // Fail instead of silently moving to 5174, which CORS would reject.
    strictPort: true,
  },
})
