// Rules for the "Add a word" form, kept apart from the component so they can be
// tested on their own. The limits mirror validate_vocabulary() in app/validation.py.

import { ApiError } from '../api/errors'
import type { Gender, VocabularyCreateRequest } from '../api/types'

export const MAX_WORD_LENGTH = 120
export const MAX_EXAMPLE_LENGTH = 500

// What the form holds while the user types. Inputs always hold text, so an
// empty gender is '' here and becomes null in the request.
export interface FormValues {
  lessonId: number | null
  spanish: string
  english: string
  gender: Gender | ''
  example: string
}

export type FormField = keyof FormValues
export type FormErrors = Partial<Record<FormField, string>>

export const EMPTY_FORM: FormValues = {
  lessonId: null,
  spanish: '',
  english: '',
  gender: '',
  example: '',
}

// Python counts characters (code points), while JavaScript's .length counts
// UTF-16 units, so an emoji is 1 in Python but 2 in .length. Spreading the
// string into an array counts code points, matching Flask.
function characterCount(text: string): number {
  return [...text].length
}

export type ValidationResult =
  | { ok: true; request: VocabularyCreateRequest }
  | { ok: false; errors: FormErrors }

// Checks the form like Flask will, trims text like Flask does, and builds the
// exact JSON body to send. Empty optional fields become null.
export function validateVocabularyForm(values: FormValues): ValidationResult {
  const errors: FormErrors = {}
  const spanish = values.spanish.trim()
  const english = values.english.trim()
  const example = values.example.trim()
  const { lessonId } = values

  if (lessonId === null || !Number.isSafeInteger(lessonId) || lessonId < 1) {
    errors.lessonId = 'Choose a lesson.'
  }

  if (spanish === '') {
    errors.spanish = 'Enter the Spanish word.'
  } else if (characterCount(spanish) > MAX_WORD_LENGTH) {
    errors.spanish = `The Spanish word must be ${MAX_WORD_LENGTH} characters or fewer.`
  }

  if (english === '') {
    errors.english = 'Enter the English translation.'
  } else if (characterCount(english) > MAX_WORD_LENGTH) {
    errors.english = `The English translation must be ${MAX_WORD_LENGTH} characters or fewer.`
  }

  if (characterCount(example) > MAX_EXAMPLE_LENGTH) {
    errors.example = `The example must be ${MAX_EXAMPLE_LENGTH} characters or fewer.`
  }

  // lessonId === null always has an error above; checking it again lets
  // TypeScript know it is a number below.
  if (Object.keys(errors).length > 0 || lessonId === null) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    request: {
      lesson_id: lessonId,
      spanish,
      english,
      gender: values.gender === '' ? null : values.gender,
      example: example === '' ? null : example,
    },
  }
}

// Our own message for each field Flask can reject. Server text is never shown.
const SERVER_FIELD_MESSAGES: Record<string, { field: FormField; message: string }> = {
  lesson_id: {
    field: 'lessonId',
    message: 'The server could not use this lesson. Reload the page and choose a lesson again.',
  },
  spanish: {
    field: 'spanish',
    message: `The server rejected the Spanish word. It is required and must be ${MAX_WORD_LENGTH} characters or fewer.`,
  },
  english: {
    field: 'english',
    message: `The server rejected the English translation. It is required and must be ${MAX_WORD_LENGTH} characters or fewer.`,
  },
  gender: {
    field: 'gender',
    message: 'The server rejected the gender. Choose masculine, feminine or no gender.',
  },
  example: {
    field: 'example',
    message: `The server rejected the example. It must be ${MAX_EXAMPLE_LENGTH} characters or fewer.`,
  },
}

const ENTRIES_KEPT = 'Your entries are still in the form.'

// Turns a failed submission into a safe summary message plus field messages.
export function describeSubmitError(error: unknown): { message: string; fieldErrors: FormErrors } {
  if (!(error instanceof ApiError)) {
    return { message: `Something went wrong. ${ENTRIES_KEPT}`, fieldErrors: {} }
  }

  if (error.status === 400) {
    const fieldErrors: FormErrors = {}
    for (const name of error.rejectedFields) {
      // Object.hasOwn ignores built-in names such as "constructor" or "toString".
      if (Object.hasOwn(SERVER_FIELD_MESSAGES, name)) {
        const known = SERVER_FIELD_MESSAGES[name]
        fieldErrors[known.field] = known.message
      }
    }
    return {
      message: `The server did not accept some values. Check the fields marked below. ${ENTRIES_KEPT}`,
      fieldErrors,
    }
  }

  if (error.kind === 'network') {
    // The request may have reached Flask before the connection failed.
    return {
      message: `${error.message} ${ENTRIES_KEPT} The word may already have been saved, so check the list before trying again.`,
      fieldErrors: {},
    }
  }

  return { message: `${error.message} ${ENTRIES_KEPT}`, fieldErrors: {} }
}
