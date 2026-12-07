import { describe, expect, it } from 'vitest'
import { makeLesson, makeWord } from '../test/helpers'
import { ApiError } from './errors'
import { parseLesson, parseList, parseVocabularyItem } from './validation'

// Returns the error a function throws, so a test can inspect it.
function errorFrom(run: () => unknown): ApiError {
  try {
    run()
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('Expected an ApiError, but nothing was thrown')
}

describe('parseLesson', () => {
  it('accepts a lesson shaped like the Flask serializer', () => {
    expect(parseLesson(makeLesson())).toEqual(makeLesson())
  })

  it('accepts a null created_at', () => {
    expect(parseLesson(makeLesson({ created_at: null })).created_at).toBeNull()
  })

  it('keeps only known fields', () => {
    expect(parseLesson({ ...makeLesson(), extra: 'ignored' })).not.toHaveProperty('extra')
  })

  it.each([
    ['a missing title', { title: undefined }],
    ['a blank title', { title: '   ' }],
    ['an id sent as text', { id: '1' }],
    ['a fractional id', { id: 1.5 }],
    ['an id of zero', { id: 0 }],
    ['an id above the safe integer limit', { id: Number.MAX_SAFE_INTEGER + 1 }],
    ['a NaN position', { position: Number.NaN }],
    ['an infinite count', { question_count: Number.POSITIVE_INFINITY }],
    ['an unknown level', { level: 'B1' }],
    ['a negative count', { vocabulary_count: -1 }],
    ['a missing created_at', { created_at: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(errorFrom(() => parseLesson({ ...makeLesson(), ...change })).kind).toBe('invalid-response')
  })

  it('accepts the largest safe id and a position of zero', () => {
    const lesson = makeLesson({ id: Number.MAX_SAFE_INTEGER, position: 0 })
    expect(parseLesson(lesson)).toEqual(lesson)
  })

  it('does not repeat the bad value in its error message', () => {
    const error = errorFrom(() => parseLesson({ ...makeLesson(), level: 'FAKE-SECRET-VALUE' }))
    expect(error.message).toContain('field "level"')
    expect(error.message).not.toContain('FAKE-SECRET-VALUE')
  })
})

describe('parseVocabularyItem', () => {
  it('accepts a word with null gender, example and lesson_title', () => {
    const word = makeWord({ gender: null, example: null, lesson_title: null })
    expect(parseVocabularyItem(word)).toEqual(word)
  })

  it('accepts both allowed genders', () => {
    expect(parseVocabularyItem(makeWord({ gender: 'masculine' })).gender).toBe('masculine')
    expect(parseVocabularyItem(makeWord({ gender: 'feminine' })).gender).toBe('feminine')
  })

  it('keeps Spanish characters exactly', () => {
    const word = makeWord({ spanish: 'el año', example: '¿Cuántos años tienes? ¡Ñandú!' })
    expect(parseVocabularyItem(word)).toEqual(word)
  })

  it.each([
    ['an unknown gender', { gender: 'neuter' }],
    ['a missing spanish word', { spanish: undefined }],
    ['a lesson_id sent as text', { lesson_id: '1' }],
    ['a numeric example', { example: 42 }],
  ])('rejects %s', (_label, change) => {
    expect(errorFrom(() => parseVocabularyItem({ ...makeWord(), ...change })).kind).toBe(
      'invalid-response',
    )
  })

  // null means "no value"; a missing field means the response is broken.
  it.each(['gender', 'example', 'lesson_title'])('accepts null but rejects a missing %s', (field) => {
    expect(() => parseVocabularyItem({ ...makeWord(), [field]: null })).not.toThrow()

    const withoutField: Record<string, unknown> = { ...makeWord() }
    delete withoutField[field]
    expect(errorFrom(() => parseVocabularyItem(withoutField)).message).toContain(`field "${field}"`)
  })
})

describe('parseList', () => {
  it('accepts an empty list', () => {
    expect(parseList([], parseLesson, 'lessons')).toEqual([])
  })

  it('rejects a response that is not a list', () => {
    expect(() => parseList({ error: 'Oops' }, parseLesson, 'lessons')).toThrow(/is not a list/)
  })

  it('rejects the whole list when one record is invalid, naming its position and field', () => {
    const records = [makeLesson(), { ...makeLesson({ id: 2 }), level: 'B1' }]
    expect(() => parseList(records, parseLesson, 'lessons')).toThrow(/lessons\[1\] field "level"/)
  })
})
