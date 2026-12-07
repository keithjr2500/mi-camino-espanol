import type { Lesson, VocabularyItem } from '../api/types'

// Builds a real Response object, like the one fetch() returns.
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// Sample records copied from real /api/lessons and /api/vocabulary responses.
export function makeLesson(overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: 1,
    title: 'Greetings and Introductions',
    level: 'A1',
    description: 'Say hello and goodbye, introduce yourself and ask how someone is doing.',
    position: 1,
    vocabulary_count: 8,
    question_count: 8,
    created_at: '2026-11-28T12:54:06.631836-06:00',
    ...overrides,
  }
}

export function makeWord(overrides: Partial<VocabularyItem> = {}): VocabularyItem {
  return {
    id: 1,
    lesson_id: 1,
    lesson_title: 'Greetings and Introductions',
    spanish: 'hola',
    english: 'hello',
    gender: null,
    example: '¡Hola! ¿Qué tal?',
    ...overrides,
  }
}

// A promise the test resolves by hand, to control the order responses arrive in.
export function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

// Bytes of a pretend MP3 and the matching POST /api/generate response.
export const FAKE_AUDIO = new Uint8Array([73, 68, 51, 4, 0, 1, 2, 3, 250, 255])

export function audioBase64(bytes: Uint8Array = FAKE_AUDIO): string {
  return btoa(String.fromCharCode(...bytes))
}

export function generatedAudioBody(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    audioData: audioBase64(),
    size: FAKE_AUDIO.length,
    contentType: 'audio/mpeg',
    voiceId: 'Lupe',
    ...overrides,
  }
}
