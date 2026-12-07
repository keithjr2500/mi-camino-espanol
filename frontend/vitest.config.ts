import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Reuses vite.config.ts (React plugin) and adds test-only settings.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom', // a simulated browser page, so components can render
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/test/setup.ts'],
      restoreMocks: true, // undo vi.fn() mocks after each test
      unstubGlobals: true, // undo vi.stubGlobal('fetch', ...) after each test
    },
  }),
)
