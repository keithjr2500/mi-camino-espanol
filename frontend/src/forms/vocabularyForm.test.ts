import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/errors'
import {
  EMPTY_FORM,
  describeSubmitError,
  validateVocabularyForm,
  type FormValues,
} from './vocabularyForm'

const validValues: FormValues = {
  lessonId: 2,
  spanish: '  el año ',
  english: ' the year  ',
  gender: 'masculine',
  example: '  ¡Feliz año nuevo!  ',
}

function errorsFor(values: FormValues) {
  const result = validateVocabularyForm(values)
  if (result.ok) throw new Error('Expected validation to fail')
  return result.errors
}

describe('validateVocabularyForm', () => {
  it('builds the exact request body, trimming text like Flask does', () => {
    expect(validateVocabularyForm(validValues)).toEqual({
      ok: true,
      request: {
        lesson_id: 2,
        spanish: 'el año',
        english: 'the year',
        gender: 'masculine',
        example: '¡Feliz año nuevo!',
      },
    })
  })

  it('sends null for an empty gender and a blank example', () => {
    const result = validateVocabularyForm({ ...validValues, gender: '', example: '   ' })
    expect(result).toMatchObject({ ok: true, request: { gender: null, example: null } })
  })

  it('reports every missing required field at once', () => {
    expect(errorsFor(EMPTY_FORM)).toEqual({
      lessonId: 'Choose a lesson.',
      spanish: 'Enter the Spanish word.',
      english: 'Enter the English translation.',
    })
  })

  it('treats whitespace-only words as blank', () => {
    expect(errorsFor({ ...validValues, spanish: '   ', english: '\t' })).toEqual({
      spanish: 'Enter the Spanish word.',
      english: 'Enter the English translation.',
    })
  })

  it.each([0, -1, 1.5, Number.NaN])('rejects the lesson id %s', (lessonId) => {
    expect(errorsFor({ ...validValues, lessonId }).lessonId).toBe('Choose a lesson.')
  })

  it('accepts 120 characters and rejects 121, as Flask does', () => {
    expect(validateVocabularyForm({ ...validValues, spanish: 'a'.repeat(120) }).ok).toBe(true)
    expect(errorsFor({ ...validValues, spanish: 'a'.repeat(121) }).spanish).toBe(
      'The Spanish word must be 120 characters or fewer.',
    )
    expect(errorsFor({ ...validValues, english: 'a'.repeat(121) }).english).toBe(
      'The English translation must be 120 characters or fewer.',
    )
  })

  it('accepts a 500-character example and rejects 501', () => {
    expect(validateVocabularyForm({ ...validValues, example: 'e'.repeat(500) }).ok).toBe(true)
    expect(errorsFor({ ...validValues, example: 'e'.repeat(501) }).example).toBe(
      'The example must be 500 characters or fewer.',
    )
  })

  it('counts characters the way Python does (an emoji counts as one)', () => {
    // '😀'.length is 2 in JavaScript but 1 in Python.
    expect(validateVocabularyForm({ ...validValues, spanish: '😀'.repeat(120) }).ok).toBe(true)
    expect(validateVocabularyForm({ ...validValues, spanish: 'ñ'.repeat(120) }).ok).toBe(true)
  })
})

describe('describeSubmitError', () => {
  it('maps fields Flask rejected to our own messages and ignores unknown names', () => {
    const error = new ApiError('http', 'ignored', 400, ['spanish', 'lesson_id', 'body', 'constructor'])
    const result = describeSubmitError(error)

    expect(Object.keys(result.fieldErrors).sort()).toEqual(['lessonId', 'spanish'])
    expect(result.fieldErrors.spanish).toContain('120 characters or fewer')
    expect(result.message).toContain('Your entries are still in the form.')
  })

  it('uses the fixed client message for server failures', () => {
    const error = new ApiError('http', 'The server had a problem loading data. Please try again.', 500)
    expect(describeSubmitError(error)).toEqual({
      message:
        'The server had a problem loading data. Please try again. Your entries are still in the form.',
      fieldErrors: {},
    })
  })

  it('warns that a network failure may have happened after the word was saved', () => {
    const error = new ApiError('network', 'Could not reach the API.')
    expect(describeSubmitError(error).message).toContain('may already have been saved')
  })

  it('gives a generic message for errors that are not ApiError', () => {
    expect(describeSubmitError(new Error('internal detail')).message).toBe(
      'Something went wrong. Your entries are still in the form.',
    )
  })
})
