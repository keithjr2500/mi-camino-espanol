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

// jsdom cannot play audio or make Blob URLs. Every test gets harmless fakes,
// recorded as spies so tests can check them (restoreMocks resets them):
// - URL.createObjectURL returns a fresh fake "blob:" address each time;
// - URL.revokeObjectURL does nothing;
// - HTMLMediaElement play() resolves and pause() does nothing.
for (const name of ['createObjectURL', 'revokeObjectURL'] as const) {
  if (!(name in URL)) {
    // Give spyOn something to replace; the beforeEach below always does.
    Object.defineProperty(URL, name, {
      configurable: true,
      writable: true,
      value: () => {
        throw new Error(`URL.${name} is not available in tests without a stub.`)
      },
    })
  }
}

let blobUrlCount = 0
beforeEach(() => {
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
    blobUrlCount += 1
    return `blob:test-${blobUrlCount}`
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})

// Remove whatever one test rendered before the next test starts.
afterEach(() => {
  cleanup()
})
