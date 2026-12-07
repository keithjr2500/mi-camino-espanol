import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

// Safety net: no test may reach a real server. Every test starts with a fetch
// that always fails. Tests that need data replace it with their own fake.
// (unstubGlobals in vitest.config.ts removes each test's fake afterwards.)
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.reject(new Error('Live HTTP request blocked in tests. Provide a fake response.')),
    ),
  )
})

// Remove whatever one test rendered before the next test starts.
afterEach(() => {
  cleanup()
})
