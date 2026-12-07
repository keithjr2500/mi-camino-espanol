// Minimal runtime checks for data coming from Flask.
// TypeScript types disappear when the code runs, so these functions check
// the real values and build clean objects that contain only known fields.
// Error messages name the field, never its value, so bad data is not echoed.

import { ApiError } from './errors'
import { GENDERS, LEVELS, type Lesson, type VocabularyItem } from './types'

type JsonObject = Record<string, unknown>

function invalid(where: string, problem: string): ApiError {
  return new ApiError('invalid-response', `Unexpected data from the API: ${where} ${problem}.`)
}

function asObject(value: unknown, where: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalid(where, 'is not an object')
  }
  return value as JsonObject
}

// Database ids: safe whole numbers starting at 1.
// Number.isSafeInteger rejects decimals, NaN, Infinity and numbers too large
// to be stored exactly in JavaScript (above 2^53 - 1).
function readId(obj: JsonObject, key: string, where: string): number {
  const value = obj[key]
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw invalid(where, `field "${key}" must be a positive whole number`)
  }
  return value
}

// Counts and positions: safe whole numbers starting at 0.
function readCount(obj: JsonObject, key: string, where: string): number {
  const value = obj[key]
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw invalid(where, `field "${key}" must be a whole number of 0 or more`)
  }
  return value
}

// Text that may be empty, such as a lesson description.
function readString(obj: JsonObject, key: string, where: string): string {
  const value = obj[key]
  if (typeof value !== 'string') {
    throw invalid(where, `field "${key}" must be text`)
  }
  return value
}

// Text that must contain something, such as a Spanish word.
function readRequiredText(obj: JsonObject, key: string, where: string): string {
  const value = readString(obj, key, where)
  if (value.trim() === '') {
    throw invalid(where, `field "${key}" must not be blank`)
  }
  return value
}

// Text or null. A missing field (undefined) is still an error,
// because Flask always sends every field.
function readNullableString(obj: JsonObject, key: string, where: string): string | null {
  const value = obj[key]
  if (value === null) {
    return null
  }
  if (typeof value !== 'string') {
    throw invalid(where, `field "${key}" must be text or null`)
  }
  return value
}

// One value from a fixed list, such as LEVELS or GENDERS.
function readChoice<T extends string>(
  obj: JsonObject,
  key: string,
  allowed: readonly T[],
  where: string,
): T {
  const value = obj[key]
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw invalid(where, `field "${key}" must be one of: ${allowed.join(', ')}`)
  }
  return value as T
}

export function parseLesson(value: unknown, where = 'lesson'): Lesson {
  const obj = asObject(value, where)
  return {
    id: readId(obj, 'id', where),
    title: readRequiredText(obj, 'title', where),
    level: readChoice(obj, 'level', LEVELS, where),
    description: readString(obj, 'description', where),
    position: readCount(obj, 'position', where),
    vocabulary_count: readCount(obj, 'vocabulary_count', where),
    question_count: readCount(obj, 'question_count', where),
    created_at: readNullableString(obj, 'created_at', where),
  }
}

export function parseVocabularyItem(value: unknown, where = 'vocabulary item'): VocabularyItem {
  const obj = asObject(value, where)
  return {
    id: readId(obj, 'id', where),
    lesson_id: readId(obj, 'lesson_id', where),
    lesson_title: readNullableString(obj, 'lesson_title', where),
    spanish: readRequiredText(obj, 'spanish', where),
    english: readRequiredText(obj, 'english', where),
    gender: obj.gender === null ? null : readChoice(obj, 'gender', GENDERS, where),
    example: readNullableString(obj, 'example', where),
  }
}

// Checks that the response is an array, then checks every item.
export function parseList<T>(
  value: unknown,
  parseItem: (item: unknown, where: string) => T,
  name: string,
): T[] {
  if (!Array.isArray(value)) {
    throw invalid(name, 'is not a list')
  }
  return value.map((item, index) => parseItem(item, `${name}[${index}]`))
}
