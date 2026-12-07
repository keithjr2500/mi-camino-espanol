import { useId, useRef, useState, type FormEvent } from 'react'
import { createVocabulary } from '../api/client'
import { GENDERS, type Gender, type Lesson, type VocabularyItem } from '../api/types'
import {
  EMPTY_FORM,
  describeSubmitError,
  validateVocabularyForm,
  type FormErrors,
  type FormValues,
} from '../forms/vocabularyForm'
import { LessonSelector } from './LessonSelector'

interface VocabularyFormProps {
  lessons: Lesson[]
  // Lesson chosen when the form first appears (the current filter, if any).
  defaultLessonId: number | null
  onCreated: (word: VocabularyItem) => void
}

export function VocabularyForm({ lessons, defaultLessonId, onCreated }: VocabularyFormProps) {
  const [values, setValues] = useState<FormValues>({ ...EMPTY_FORM, lessonId: defaultLessonId })
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // A ref changes immediately (state changes on the next render), so a second
  // submit that arrives before React re-renders is still blocked.
  const requestInFlight = useRef(false)

  function update<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    if (requestInFlight.current) {
      return
    }

    const result = validateVocabularyForm(values)
    if (!result.ok) {
      setErrors(result.errors)
      setFormError('Please correct the fields marked below.')
      return
    }

    requestInFlight.current = true
    setSubmitting(true)
    setErrors({})
    setFormError(null)
    try {
      const word = await createVocabulary(result.request)
      // Clear the word fields but keep the lesson, ready for the next word.
      setValues((current) => ({ ...EMPTY_FORM, lessonId: current.lessonId }))
      onCreated(word)
    } catch (error) {
      // Keep everything the user typed; show safe messages only.
      const { message, fieldErrors } = describeSubmitError(error)
      setErrors(fieldErrors)
      setFormError(message)
    } finally {
      requestInFlight.current = false
      setSubmitting(false)
    }
  }

  return (
    <form className="vocab-form" onSubmit={handleSubmit} noValidate aria-busy={submitting}>
      {/* A disabled fieldset disables every field and the button inside it. */}
      <fieldset disabled={submitting}>
        <legend>Add a word</legend>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <LessonSelector
          label="Add to lesson"
          emptyOptionLabel="Choose a lesson..."
          lessons={lessons}
          selectedLessonId={values.lessonId}
          onChange={(lessonId) => update('lessonId', lessonId)}
          error={errors.lessonId}
        />

        <TextField
          label="Spanish word"
          lang="es"
          value={values.spanish}
          onChange={(text) => update('spanish', text)}
          error={errors.spanish}
          required
        />

        <TextField
          label="English translation"
          value={values.english}
          onChange={(text) => update('english', text)}
          error={errors.english}
          required
        />

        <GenderField
          value={values.gender}
          onChange={(gender) => update('gender', gender)}
          error={errors.gender}
        />

        <TextField
          label="Example sentence (optional)"
          lang="es"
          value={values.example}
          onChange={(text) => update('example', text)}
          error={errors.example}
        />

        <button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Add word'}
        </button>
      </fieldset>
    </form>
  )
}

interface TextFieldProps {
  label: string
  value: string
  onChange: (text: string) => void
  error?: string
  lang?: string
  required?: boolean
}

// One labelled text input with an optional error message linked to it.
function TextField({ label, value, onChange, error, lang, required = false }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        lang={lang}
        value={value}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}

interface GenderFieldProps {
  value: Gender | ''
  onChange: (gender: Gender | '') => void
  error?: string
}

function GenderField({ value, onChange, error }: GenderFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="form-field">
      <label htmlFor={id}>Gender (optional)</label>
      <select
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          const choice = event.target.value
          onChange(choice === 'masculine' || choice === 'feminine' ? choice : '')
        }}
      >
        <option value="">No gender</option>
        {GENDERS.map((gender) => (
          <option key={gender} value={gender}>
            {gender}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}
