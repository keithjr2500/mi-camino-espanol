import { describe, expect, it, vi } from 'vitest'
import { describePronunciationError, formatTime } from '../audio/pronunciation'
import { API_BASE_URL, generateSpeech, getHistory, getStats } from './client'
import { ApiError } from './errors'
import { MAX_AUDIO_BYTES } from './types'
import { decodeBase64, parseGeneratedAudio, parseHistoryItem, parseStats } from './validation'
import { FAKE_AUDIO, audioBase64, deferred, generatedAudioBody, jsonResponse } from '../test/helpers'

function stubFetch(fake: () => Promise<Response>) {
  const fetchMock = vi.fn((_url: string, _init?: RequestInit) => fake())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function errorOf(action: () => unknown): ApiError {
  try {
    action()
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('Expected an ApiError')
}

describe('decodeBase64', () => {
  it('decodes standard Base64 with and without padding', () => {
    const bytes = (text: string) => Array.from(decodeBase64(text) ?? [])
    expect(bytes('aGVsbG8=')).toEqual([104, 101, 108, 108, 111]) // "hello"
    expect(bytes('aGk=')).toEqual([104, 105]) // "hi"
    expect(bytes('aGV5')).toEqual([104, 101, 121]) // "hey"
    expect(bytes(audioBase64())).toEqual(Array.from(FAKE_AUDIO))
  })

  it.each(['', 'aGVsbG8', 'aGV sbG8=', 'aGVs\nbG8=', 'a-b_', '====', 'aGk==', '=aGk'])(
    'rejects %j',
    (text) => {
      expect(decodeBase64(text)).toBeNull()
    },
  )

  it('rejects text longer than the audio limit allows', () => {
    expect(decodeBase64('A'.repeat(Math.ceil(MAX_AUDIO_BYTES / 3) * 4 + 4))).toBeNull()
  })
})

describe('parseGeneratedAudio', () => {
  it('returns the decoded audio and metadata', () => {
    expect(parseGeneratedAudio(generatedAudioBody())).toEqual({
      id: 7,
      audio: FAKE_AUDIO,
      size: FAKE_AUDIO.length,
      contentType: 'audio/mpeg',
      voiceId: 'Lupe',
    })
  })

  it.each([
    ['a size that does not match the audio', { size: FAKE_AUDIO.length + 1 }, '"audioData" does not match'],
    ['a zero size', { size: 0 }, '"size"'],
    ['a size above the limit', { size: MAX_AUDIO_BYTES + 1 }, '"size"'],
    ['invalid Base64', { audioData: 'not base64!' }, '"audioData"'],
    ['empty audio', { audioData: '' }, '"audioData"'],
    ['audio that is not text', { audioData: 123 }, '"audioData"'],
    ['another content type', { contentType: 'audio/ogg' }, '"contentType"'],
    ['a voice outside the allowlist', { voiceId: 'Joanna' }, '"voiceId"'],
    ['an invalid id', { id: 0 }, '"id"'],
    ['a missing id', { id: undefined }, '"id"'],
  ])('rejects %s', (_label, overrides, field) => {
    const error = errorOf(() => parseGeneratedAudio(generatedAudioBody(overrides)))
    expect(error.kind).toBe('invalid-response')
    expect(error.message).toContain(field)
    expect(error.message).not.toContain(audioBase64()) // never echoes the data
  })

  it('rejects a body that is not an object', () => {
    expect(errorOf(() => parseGeneratedAudio([generatedAudioBody()])).kind).toBe('invalid-response')
  })
})

describe('history and stats parsing', () => {
  const item = { id: 3, text: '¿Cómo estás?', voiceId: 'Lupe', size: 4200, createdAt: '2026-12-06T12:00:00' }

  it('accepts valid records and keeps Spanish text exactly', () => {
    expect(parseHistoryItem(item)).toEqual(item)
    expect(parseHistoryItem({ ...item, createdAt: null }).createdAt).toBeNull()
    expect(parseStats({ totalGenerations: 4, mostUsedVoice: 'Lupe' })).toEqual({
      totalGenerations: 4,
      mostUsedVoice: 'Lupe',
    })
    expect(parseStats({ totalGenerations: 0, mostUsedVoice: null }).mostUsedVoice).toBeNull()
  })

  it('rejects invalid records', () => {
    expect(() => parseHistoryItem({ ...item, size: -1 })).toThrow(ApiError)
    expect(() => parseHistoryItem({ ...item, text: '' })).toThrow(ApiError)
    expect(() => parseStats({ totalGenerations: -1, mostUsedVoice: null })).toThrow(ApiError)
    expect(() => parseStats({ totalGenerations: 1 })).toThrow(ApiError)
  })
})

describe('generateSpeech', () => {
  it('posts the exact JSON body with the signal and returns decoded audio', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(generatedAudioBody()))
    const controller = new AbortController()

    const result = await generateSpeech({ vocabularyId: 5, voiceId: 'Lupe' }, controller.signal)

    expect(result.audio).toEqual(FAKE_AUDIO)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`${API_BASE_URL}/api/generate`)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe('{"vocabularyId":5,"voiceId":"Lupe"}')
    expect(init?.headers).toEqual({ Accept: 'application/json', 'Content-Type': 'application/json' })
    // fetch gets the request's own signal, which also carries the 30-second timeout.
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('passes a caller cancellation on to the fetch signal', async () => {
    const pending = deferred<Response>()
    const fetchMock = stubFetch(() => pending.promise)
    const controller = new AbortController()

    const request = generateSpeech({ vocabularyId: 5, voiceId: 'Lupe' }, controller.signal)
    const fetchSignal = fetchMock.mock.calls[0][1]?.signal
    expect(fetchSignal?.aborted).toBe(false)

    controller.abort()
    expect(fetchSignal?.aborted).toBe(true)
    pending.resolve(jsonResponse(generatedAudioBody()))
    await request.catch(() => undefined) // the fake ignores the signal; only the hand-off matters here
  })

  it.each([502, 503, 500])('reports HTTP %i once, without retrying', async (status) => {
    const fetchMock = stubFetch(async () => jsonResponse({ error: 'secret AWS detail' }, status))
    const error = await generateSpeech({ vocabularyId: 5, voiceId: 'Lupe' }, new AbortController().signal).catch(
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(status)
    expect((error as ApiError).message).not.toContain('secret')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports a network failure once, without retrying', async () => {
    const fetchMock = stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(
      generateSpeech({ vocabularyId: 5, voiceId: 'Lupe' }, new AbortController().signal),
    ).rejects.toMatchObject({ kind: 'network' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('rejects a malformed success response', async () => {
    stubFetch(async () => jsonResponse(generatedAudioBody({ size: 999 })))
    await expect(
      generateSpeech({ vocabularyId: 5, voiceId: 'Lupe' }, new AbortController().signal),
    ).rejects.toMatchObject({ kind: 'invalid-response' })
  })
})

describe('getHistory and getStats', () => {
  it('read the two GET endpoints', async () => {
    const fetchMock = stubFetch(async () => jsonResponse([]))
    await getHistory(new AbortController().signal)
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/history`)
    expect(fetchMock.mock.calls[0][1]?.method).toBe('GET')

    stubFetch(async () => jsonResponse({ totalGenerations: 0, mostUsedVoice: null }))
    await expect(getStats(new AbortController().signal)).resolves.toEqual({
      totalGenerations: 0,
      mostUsedVoice: null,
    })
  })

  it('reject a history response that is not a list', async () => {
    stubFetch(async () => jsonResponse({ items: [] }))
    await expect(getHistory(new AbortController().signal)).rejects.toMatchObject({
      kind: 'invalid-response',
    })
  })
})

describe('describePronunciationError', () => {
  it.each([
    [new ApiError('http', 'x', 404), 'not found'],
    [new ApiError('http', 'x', 503), 'temporarily unavailable'],
    [new ApiError('http', 'x', 502), 'could not create audio'],
    [new ApiError('http', 'x', 413), 'did not accept'],
    [new ApiError('http', 'x', 500), 'had a problem'],
    [new ApiError('invalid-response', 'x'), 'could not be used'],
    [new ApiError('network', 'Could not reach the API.'), 'may still have been created'],
    [new Error('internal'), 'Something went wrong'],
  ])('gives a fixed message for %o', (error, expected) => {
    const message = describePronunciationError(error)
    expect(message).toContain(expected)
    expect(message).not.toContain('internal')
  })
})

describe('formatTime', () => {
  it.each([
    [0, '0:00'],
    [1.9, '0:01'],
    [75.4, '1:15'],
    [Number.NaN, '0:00'],
    [Number.POSITIVE_INFINITY, '0:00'],
    [-3, '0:00'],
  ])('formats %s as %s', (seconds, expected) => {
    expect(formatTime(seconds)).toBe(expected)
  })
})
