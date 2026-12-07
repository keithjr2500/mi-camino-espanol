import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, makeLesson, makeWord } from '../test/helpers'
import { API_BASE_URL, getLessons, getVocabulary } from './client'
import { ApiError, type ApiErrorKind } from './errors'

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
