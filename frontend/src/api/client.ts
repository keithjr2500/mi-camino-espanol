// The only module that talks to Flask. Reads use GET; creating a word and
// generating a pronunciation use POST. Nothing here retries a request
// automatically. AWS is never called from the browser: Flask calls Polly.

import { describeApiLocation, resolveApiBaseUrl } from './config'
import { ApiError } from './errors'
import type {
  GeneratedAudio,
  GenerateRequest,
  GenerationHistoryItem,
  GenerationStats,
  Lesson,
  VocabularyCreateRequest,
  VocabularyItem,
} from './types'
import {
  parseGeneratedAudio,
  parseHistoryItem,
  parseLesson,
  parseList,
  parseStats,
  parseVocabularyItem,
} from './validation'

// Public, non-secret address of the Flask API (decision D3, revisited for Docker).
// Local development leaves VITE_API_BASE_URL unset: http://127.0.0.1:5000.
// The Docker build sets it to '' so requests go to /api on the same origin.
// Never put credentials here or in VITE_* variables: they end up in the browser.
export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL)

// Messages for HTTP error statuses are written here, in the frontend.
// The server's own error text is never shown, because an unexpected server
// error could contain internal details (paths, SQL, connection settings).
function messageForStatus(status: number): string {
  if (status === 404) {
    return 'The requested data was not found on the server.'
  }
  if (status === 409) {
    return 'The data conflicts with an existing record.'
  }
  if (status === 503) {
    return 'The service is temporarily unavailable. Check that Flask and PostgreSQL are running.'
  }
  if (status >= 500) {
    return 'The server had a problem loading data. Please try again.'
  }
  return `The server did not accept the request (HTTP ${status}).`
}

// For a 400 response, Flask sends {"error": "...", "details": {"field": "message"}}.
// Only the field NAMES are read. They are used to look up our own messages
// and are never displayed, so server text cannot reach the page.
async function readRejectedFields(response: Response): Promise<string[]> {
  try {
    const body: unknown = JSON.parse(await response.text())
    const details =
      typeof body === 'object' && body !== null ? (body as { details?: unknown }).details : null
    if (typeof details !== 'object' || details === null || Array.isArray(details)) {
      return []
    }
    return Object.keys(details)
  } catch {
    return []
  }
}

interface RequestOptions {
  method: 'GET' | 'POST'
  body?: unknown // sent as JSON when present
  signal?: AbortSignal
}

// How long the browser waits for one request, including reading its body.
// This is a waiting policy for the page, not a limit on the server: when it
// runs out the browser stops waiting, but Flask (and Polly) may still finish
// the work, save a word or create paid audio.
export const REQUEST_TIMEOUT_MS = 30_000

// Wraps sendRequest with the timeout. One internal AbortController ends the
// request for either reason:
// - the caller aborts `signal` (for example the user chose another lesson):
//   the abort error is passed through unchanged and is never shown;
// - the timer runs out: the request fails with a 'network' ApiError, so the
//   existing "may already have been saved / created" warnings still apply.
// The timer and the abort listener are always removed when the request ends.
async function requestJson(path: string, { method, body, signal }: RequestOptions): Promise<unknown> {
  signal?.throwIfAborted() // cancelled before it started: send nothing

  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)
  const forwardAbort = () => controller.abort(signal?.reason)
  signal?.addEventListener('abort', forwardAbort)

  try {
    return await sendRequest(path, method, body, controller.signal)
  } catch (error) {
    if (timedOut && !signal?.aborted) {
      throw new ApiError(
        'network',
        `The API at ${describeApiLocation(API_BASE_URL)} did not respond within ` +
          `${REQUEST_TIMEOUT_MS / 1000} seconds, so the browser stopped waiting. ` +
          'Check that Flask is running and responding.',
      )
    }
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', forwardAbort)
  }
}

async function sendRequest(
  path: string,
  method: RequestOptions['method'],
  body: unknown,
  signal: AbortSignal,
): Promise<unknown> {
  const init: RequestInit = { method, headers: { Accept: 'application/json' }, signal }
  if (body !== undefined) {
    init.headers = { Accept: 'application/json', 'Content-Type': 'application/json' }
    init.body = JSON.stringify(body)
  }

  // 1. Send the request. fetch() only rejects when no response arrives at all.
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init)
  } catch (error) {
    if (signal.aborted) throw error // cancelled or timed out: requestJson decides
    throw new ApiError(
      'network',
      `Could not reach the API at ${describeApiLocation(API_BASE_URL)}. Check that Flask is running, ` +
        'that the network connection works, and that this page address is allowed by CORS.',
    )
  }

  // 2. Error status (4xx or 5xx): use our own message, not the server's text.
  if (!response.ok) {
    const rejectedFields = response.status === 400 ? await readRejectedFields(response) : []
    throw new ApiError('http', messageForStatus(response.status), response.status, rejectedFields)
  }

  // 3. Read the whole body as text.
  let text: string
  try {
    text = await response.text()
  } catch (error) {
    if (signal.aborted) throw error
    throw new ApiError('network', 'The connection to the API was interrupted.')
  }

  // 4. Turn the text into JSON.
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new ApiError('invalid-json', 'The API returned data that is not valid JSON.', response.status)
  }
}

export async function getLessons(signal: AbortSignal): Promise<Lesson[]> {
  const body = await requestJson('/api/lessons', { method: 'GET', signal })
  return parseList(body, parseLesson, 'lessons')
}

export async function getVocabulary(
  lessonId: number | null,
  signal: AbortSignal,
): Promise<VocabularyItem[]> {
  const path = lessonId === null ? '/api/vocabulary' : `/api/vocabulary?lesson_id=${lessonId}`
  const body = await requestJson(path, { method: 'GET', signal })
  return parseList(body, parseVocabularyItem, 'vocabulary')
}

// Creates one word. Flask answers 201 with the saved record, which is checked
// like any other response. A failed POST is never retried automatically,
// because a retry could save the same word twice.
export async function createVocabulary(request: VocabularyCreateRequest): Promise<VocabularyItem> {
  const body = await requestJson('/api/vocabulary', { method: 'POST', body: request })
  return parseVocabularyItem(body, 'created vocabulary item')
}

// Asks Flask to create a pronunciation with Amazon Polly. Each call can cost
// money, so it is never retried automatically. Aborting the signal stops the
// browser from waiting, but it cannot stop work Flask or AWS already started.
export async function generateSpeech(
  request: GenerateRequest,
  signal: AbortSignal,
): Promise<GeneratedAudio> {
  const body = await requestJson('/api/generate', { method: 'POST', body: request, signal })
  return parseGeneratedAudio(body)
}

export async function getHistory(signal: AbortSignal): Promise<GenerationHistoryItem[]> {
  const body = await requestJson('/api/history', { method: 'GET', signal })
  return parseList(body, parseHistoryItem, 'history')
}

export async function getStats(signal: AbortSignal): Promise<GenerationStats> {
  const body = await requestJson('/api/stats', { method: 'GET', signal })
  return parseStats(body)
}
