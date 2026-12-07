import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, makeLesson, makeWord } from '../test/helpers'
import { API_BASE_URL, REQUEST_TIMEOUT_MS, createVocabulary, getLessons, getVocabulary } from './client'
import { ApiError, type ApiErrorKind } from './errors'
import type { VocabularyCreateRequest } from './types'

// Replaces the default (always failing) fetch with a fake for one test.
function stubFetch(fake: (url: string, init?: RequestInit) => Promise<Response>) {
  const fetchMock = vi.fn(fake)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

// Waits for a promise to fail and checks it failed with the expected ApiError kind.
async function expectApiError(promise: Promise<unknown>, kind: ApiErrorKind): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (reason: unknown) => reason,
  )
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).kind).toBe(kind)
  return error as ApiError
}

const signal = () => new AbortController().signal

describe('test safety net', () => {
  it('blocks live HTTP when a test supplies no fake response', async () => {
    await expect(fetch(`${API_BASE_URL}/api/lessons`)).rejects.toThrow(/Live HTTP request blocked/)
  })
})

describe('getLessons', () => {
  it('sends a GET request and returns validated lessons', async () => {
    const fetchMock = stubFetch(async () => jsonResponse([makeLesson()]))

    await expect(getLessons(signal())).resolves.toEqual([makeLesson()])
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/lessons`,
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('reports 503 with a fixed message and the status code', async () => {
    stubFetch(async () => jsonResponse({ error: 'Database offline.' }, 503))

    const error = await expectApiError(getLessons(signal()), 'http')
    expect(error.status).toBe(503)
    expect(error.message).toBe(
      'The service is temporarily unavailable. Check that Flask and PostgreSQL are running.',
    )
  })

  it('never passes server error text through to the message', async () => {
    stubFetch(async () =>
      jsonResponse({ error: 'connection failed: password=FAKE-SECRET-VALUE host=internal' }, 500),
    )

    const error = await expectApiError(getLessons(signal()), 'http')
    expect(error.message).toBe('The server had a problem loading data. Please try again.')
    expect(error.message).not.toContain('FAKE-SECRET-VALUE')
  })

  it.each([
    [404, 'The requested data was not found on the server.'],
    [400, 'The server did not accept the request (HTTP 400).'],
    [502, 'The server had a problem loading data. Please try again.'],
  ])('maps HTTP %i to a fixed message', async (status, message) => {
    stubFetch(async () => new Response('<h1>Error page</h1>', { status }))

    const error = await expectApiError(getLessons(signal()), 'http')
    expect(error.message).toBe(message)
  })

  it('reports malformed JSON in a successful response', async () => {
    stubFetch(async () => new Response('{"id": 1,', { status: 200 }))

    await expectApiError(getLessons(signal()), 'invalid-json')
  })

  it('reports a successful response with an unexpected structure', async () => {
    stubFetch(async () => jsonResponse({ lessons: [] }))

    await expectApiError(getLessons(signal()), 'invalid-response')
  })

  it('reports a network failure, naming connectivity and CORS as possible causes', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })

    const error = await expectApiError(getLessons(signal()), 'network')
    expect(error.status).toBeNull()
    expect(error.message).toContain(API_BASE_URL)
    expect(error.message).toContain('network connection')
    expect(error.message).toContain('CORS')
  })

  it('passes cancellation through instead of reporting an error', async () => {
    // A fake fetch that behaves like the real one: it rejects when aborted.
    stubFetch(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'))
          })
        }),
    )
    const controller = new AbortController()

    const request = getLessons(controller.signal)
    controller.abort()

    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
    await expect(request).rejects.not.toBeInstanceOf(ApiError)
  })
})

describe('getVocabulary', () => {
  it('requests all vocabulary when no lesson is selected', async () => {
    const fetchMock = stubFetch(async () => jsonResponse([makeWord()]))

    await getVocabulary(null, signal())
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/api/vocabulary`, expect.anything())
  })

  it('adds lesson_id when a lesson is selected', async () => {
    const fetchMock = stubFetch(async () => jsonResponse([makeWord({ lesson_id: 3 })]))

    await getVocabulary(3, signal())
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/vocabulary?lesson_id=3`,
      expect.objectContaining({ method: 'GET' }),
    )
  })
})

describe('createVocabulary', () => {
  const request: VocabularyCreateRequest = {
    lesson_id: 2,
    spanish: 'el año',
    english: 'the year',
    gender: 'masculine',
    example: null,
  }
  const saved = makeWord({ id: 97, lesson_id: 2, lesson_title: 'Numbers', spanish: 'el año', english: 'the year', gender: 'masculine', example: null })

  it('sends one POST with the exact JSON body and returns the validated record', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(saved, 201))

    await expect(createVocabulary(request)).resolves.toEqual(saved)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/api/vocabulary`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: '{"lesson_id":2,"spanish":"el año","english":"the year","gender":"masculine","example":null}',
      // The request's own timeout signal (there is no caller signal for a POST).
      signal: expect.any(AbortSignal),
    })
  })

  it('rejects a 201 response whose record does not match the contract', async () => {
    stubFetch(async () => jsonResponse({ ...saved, id: 'ninety-seven' }, 201))

    await expectApiError(createVocabulary(request), 'invalid-response')
  })

  it('keeps only the names of fields Flask rejected, never its messages', async () => {
    stubFetch(async () =>
      jsonResponse(
        { error: 'Validation failed.', details: { spanish: 'FAKE-SECRET-VALUE spanish is too long.' } },
        400,
      ),
    )

    const error = await expectApiError(createVocabulary(request), 'http')
    expect(error.status).toBe(400)
    expect(error.rejectedFields).toEqual(['spanish'])
    expect(error.message).not.toContain('FAKE-SECRET-VALUE')
  })

  it.each([
    ['a body that is not JSON', new Response('<h1>Bad Request</h1>', { status: 400 })],
    ['details that are not an object', jsonResponse({ error: 'x', details: ['spanish'] }, 400)],
  ])('treats %s as no field information', async (_label, response) => {
    stubFetch(async () => response)

    const error = await expectApiError(createVocabulary(request), 'http')
    expect(error.rejectedFields).toEqual([])
  })

  it.each([
    [404, 'The requested data was not found on the server.'],
    [500, 'The server had a problem loading data. Please try again.'],
    [503, 'The service is temporarily unavailable. Check that Flask and PostgreSQL are running.'],
  ])('reports HTTP %i with a fixed message and does not retry', async (status, message) => {
    const fetchMock = stubFetch(async () => jsonResponse({ error: 'internal detail' }, status))

    const error = await expectApiError(createVocabulary(request), 'http')
    expect(error.message).toBe(message)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports a network failure once, without retrying', async () => {
    const fetchMock = stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })

    await expectApiError(createVocabulary(request), 'network')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

// --- Request timeout -----------------------------------------------------------

// A fake fetch that never answers on its own but, like the real fetch(),
// rejects with the signal's reason as soon as its signal is aborted.
function stubStalledFetch() {
  return stubFetch(
    (_url, init) =>
      new Promise<Response>((_resolve, reject) => {
        const requestSignal = init?.signal
        if (requestSignal?.aborted) {
          reject(requestSignal.reason)
          return
        }
        requestSignal?.addEventListener('abort', () => reject(requestSignal.reason), { once: true })
      }),
  )
}

// A fake fetch whose headers arrive at once but whose body never finishes.
// Like a real browser, aborting the request's signal makes the body read fail.
function stubStalledBodyFetch() {
  return stubFetch(async (_url, init) => {
    const stream = new ReadableStream<Uint8Array>({
      start(streamController) {
        streamController.enqueue(new TextEncoder().encode('[{"id": 1,'))
        init?.signal?.addEventListener('abort', () => streamController.error(init.signal?.reason), {
          once: true,
        })
      },
    })
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'application/json' } })
  })
}

// Records how a promise settles without awaiting it, so a test can check
// "still pending" at 29.999 seconds and "failed" at 30 seconds.
function track<T>(promise: Promise<T>) {
  const outcome: { status: 'pending' | 'fulfilled' | 'rejected'; value?: T; reason?: unknown } = {
    status: 'pending',
  }
  promise.then(
    (value) => Object.assign(outcome, { status: 'fulfilled', value }),
    (reason: unknown) => Object.assign(outcome, { status: 'rejected', reason }),
  )
  return outcome
}

// Wraps a caller's signal so the test can see which abort listeners were added and removed.
function spyOnListeners(callerSignal: AbortSignal) {
  const added = vi.spyOn(callerSignal, 'addEventListener')
  const removed = vi.spyOn(callerSignal, 'removeEventListener')
  return {
    allRemoved: () =>
      added.mock.calls.length > 0 &&
      added.mock.calls.every(([type, listener]) =>
        removed.mock.calls.some(([removedType, removedListener]) => removedType === type && removedListener === listener),
      ),
  }
}

const TIMEOUT_MESSAGE = /did not respond within 30 seconds, so the browser stopped waiting/

describe('request timeout', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('is a 30-second browser waiting policy', () => {
    expect(REQUEST_TIMEOUT_MS).toBe(30_000)
  })

  it('returns data that arrives before the deadline, then clears its timer and listener', async () => {
    stubFetch(async () => jsonResponse([makeLesson()]))
    const controller = new AbortController()
    const listeners = spyOnListeners(controller.signal)

    await expect(getLessons(controller.signal)).resolves.toEqual([makeLesson()])

    expect(vi.getTimerCount()).toBe(0)
    expect(listeners.allRemoved()).toBe(true)
  })

  it('fails with a clear network error when fetch stalls for 30 seconds', async () => {
    const fetchMock = stubStalledFetch()
    const controller = new AbortController()
    const listeners = spyOnListeners(controller.signal)
    const outcome = track(getLessons(controller.signal))

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1)
    expect(outcome.status).toBe('pending')

    await vi.advanceTimersByTimeAsync(1)
    expect(outcome.status).toBe('rejected')
    expect(outcome.reason).toBeInstanceOf(ApiError)
    const error = outcome.reason as ApiError
    expect(error.kind).toBe('network')
    expect(error.status).toBeNull()
    expect(error.message).toMatch(TIMEOUT_MESSAGE)
    expect(error.message).toContain(API_BASE_URL)

    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true) // the fetch was told to stop
    expect(controller.signal.aborted).toBe(false) // the caller did not cancel anything
    expect(fetchMock).toHaveBeenCalledTimes(1) // no automatic retry
    expect(vi.getTimerCount()).toBe(0)
    expect(listeners.allRemoved()).toBe(true)
  })

  it('also times out when the response body never finishes', async () => {
    stubStalledBodyFetch()
    const outcome = track(getLessons(signal()))

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1)
    expect(outcome.status).toBe('pending')

    await vi.advanceTimersByTimeAsync(1)
    expect(outcome.status).toBe('rejected')
    expect((outcome.reason as ApiError).kind).toBe('network')
    expect((outcome.reason as ApiError).message).toMatch(TIMEOUT_MESSAGE)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('treats a caller cancellation before the deadline as cancellation, not a timeout', async () => {
    const fetchMock = stubStalledFetch()
    const controller = new AbortController()
    const listeners = spyOnListeners(controller.signal)
    const outcome = track(getLessons(controller.signal))

    await vi.advanceTimersByTimeAsync(1_000)
    controller.abort()
    await vi.advanceTimersByTimeAsync(0)

    expect(outcome.status).toBe('rejected')
    expect(outcome.reason).not.toBeInstanceOf(ApiError)
    expect(outcome.reason).toMatchObject({ name: 'AbortError' })
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true)
    expect(vi.getTimerCount()).toBe(0) // the 30-second timer was cancelled too
    expect(listeners.allRemoved()).toBe(true)

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS) // nothing else happens later
    expect(outcome.reason).toMatchObject({ name: 'AbortError' })
  })

  it('sends nothing when the caller signal was already aborted', async () => {
    const fetchMock = stubStalledFetch()
    const controller = new AbortController()
    controller.abort()

    await expect(getLessons(controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([
    ['a network failure', 'network', async () => Promise.reject(new TypeError('Failed to fetch'))],
    ['an HTTP 500', 'http', async () => jsonResponse({ error: 'internal detail' }, 500)],
  ] as const)('clears its timer and listener after %s, without retrying', async (_label, kind, fake) => {
    const fetchMock = stubFetch(fake)
    const controller = new AbortController()
    const listeners = spyOnListeners(controller.signal)

    const error = await expectApiError(getLessons(controller.signal), kind)
    expect(error.message).not.toMatch(TIMEOUT_MESSAGE)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
    expect(listeners.allRemoved()).toBe(true)
  })

  it('times out a stalled POST once, without retrying it', async () => {
    const fetchMock = stubStalledFetch()
    const outcome = track(
      createVocabulary({ lesson_id: 2, spanish: 'el año', english: 'the year', gender: null, example: null }),
    )

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS)

    expect((outcome.reason as ApiError).kind).toBe('network')
    expect((outcome.reason as ApiError).message).toMatch(TIMEOUT_MESSAGE)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})
