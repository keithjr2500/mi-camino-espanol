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
