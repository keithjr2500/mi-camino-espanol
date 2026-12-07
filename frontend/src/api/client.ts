// The only module that talks to Flask. Every request is a GET.

import { ApiError } from './errors'
import type { Lesson, VocabularyItem } from './types'
import { parseLesson, parseList, parseVocabularyItem } from './validation'

// Public, non-secret address of the local Flask API (decision D3).
// Never put credentials here or in VITE_* variables: they end up in the browser.
export const API_BASE_URL = 'http://127.0.0.1:5000'

// Messages for HTTP error statuses are written here, in the frontend.
// The server's own error text is never shown, because an unexpected server
// error could contain internal details (paths, SQL, connection settings).
function messageForStatus(status: number): string {
  if (status === 404) {
    return 'The requested data was not found on the server.'
  }
  if (status === 503) {
    return 'The service is temporarily unavailable. Check that Flask and PostgreSQL are running.'
  }
  if (status >= 500) {
    return 'The server had a problem loading data. Please try again.'
  }
  return `The server did not accept the request (HTTP ${status}).`
}

// Note: there is no request timeout yet. A server that accepts the connection
// but never answers leaves the page loading until the user changes lesson or
// reloads. A timeout (for example AbortSignal.timeout) is deferred.
async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
  // 1. Send the request. fetch() only rejects when no response arrives at all.
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error // cancelled on purpose: not a failure to show
    throw new ApiError(
      'network',
      `Could not reach the API at ${API_BASE_URL}. Check that Flask is running, ` +
        'that the network connection works, and that this page address is allowed by CORS.',
    )
  }

  // 2. Error status (4xx or 5xx): use our own message, not the server's text.
  if (!response.ok) {
    throw new ApiError('http', messageForStatus(response.status), response.status)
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
  const body = await getJson('/api/lessons', signal)
  return parseList(body, parseLesson, 'lessons')
}

export async function getVocabulary(
  lessonId: number | null,
  signal: AbortSignal,
): Promise<VocabularyItem[]> {
  const path = lessonId === null ? '/api/vocabulary' : `/api/vocabulary?lesson_id=${lessonId}`
  const body = await getJson(path, signal)
  return parseList(body, parseVocabularyItem, 'vocabulary')
}
