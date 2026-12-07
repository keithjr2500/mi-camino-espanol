// Shapes of the JSON that Flask returns. They mirror app/models.py:
// LEVELS, GENDERS, Lesson.to_dict() and Vocabulary.to_dict().
// Field names stay snake_case so they match the JSON exactly.

export const LEVELS = ['A1', 'A2'] as const
export const GENDERS = ['masculine', 'feminine'] as const

export type Level = (typeof LEVELS)[number]
export type Gender = (typeof GENDERS)[number]

// One item from GET /api/lessons
export interface Lesson {
  id: number
  title: string
  level: Level
  description: string
  position: number
  vocabulary_count: number
  question_count: number
  created_at: string | null
}

// One item from GET /api/vocabulary
export interface VocabularyItem {
  id: number
  lesson_id: number
  lesson_title: string | null
  spanish: string
  english: string
  gender: Gender | null
  example: string | null
}

// Body of POST /api/vocabulary. Mirrors validate_vocabulary() in app/validation.py:
// lesson_id is a whole number of 1 or more, spanish and english are required
// text (120 characters at most), gender is one of GENDERS or null, and example
// is optional text (500 characters at most) or null.
export interface VocabularyCreateRequest {
  lesson_id: number
  spanish: string
  english: string
  gender: Gender | null
  example: string | null
}

// --- Pronunciation (Amazon Polly through Flask) -------------------------------
// Mirrors the allowlist and limits in app/config.py. Only Flask talks to AWS;
// the browser never sees AWS credentials.
export const VOICES = ['Lupe'] as const
export type VoiceId = (typeof VOICES)[number]
export const DEFAULT_VOICE: VoiceId = 'Lupe'
export const AUDIO_CONTENT_TYPE = 'audio/mpeg'
export const MAX_AUDIO_BYTES = 1_000_000

// Body of POST /api/generate: exactly one of text or vocabularyId.
// This app sends vocabularyId, so Flask reads the stored Spanish word itself.
export type GenerateRequest =
  | { vocabularyId: number; voiceId: VoiceId }
  | { text: string; voiceId: VoiceId }

// Checked and decoded response of POST /api/generate. The Base64 text from
// Flask has already been turned into bytes and its length matched to `size`.
export interface GeneratedAudio {
  id: number
  audio: Uint8Array<ArrayBuffer>
  size: number
  contentType: typeof AUDIO_CONTENT_TYPE
  voiceId: VoiceId
}

// One item from GET /api/history (camelCase, as in the Day 3 challenge).
// voiceId stays a plain string: older records could use another voice.
export interface GenerationHistoryItem {
  id: number
  text: string
  voiceId: string
  size: number
  createdAt: string | null
}

// GET /api/stats. mostUsedVoice is null when nothing has been generated yet.
export interface GenerationStats {
  totalGenerations: number
  mostUsedVoice: string | null
}
