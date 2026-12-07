import { useId } from 'react'
import type { Lesson } from '../api/types'

interface LessonSelectorProps {
  lessons: Lesson[]
  selectedLessonId: number | null
  onChange: (lessonId: number | null) => void
  label?: string
  // Text of the empty choice (value ''), which means "no lesson chosen".
  // The filter uses it for "All lessons"; the form for "Choose a lesson...".
  emptyOptionLabel?: string
  error?: string
}

export function LessonSelector({
  lessons,
  selectedLessonId,
  onChange,
  label = 'Lesson',
  emptyOptionLabel = 'All lessons',
  error,
}: LessonSelectorProps) {
  const selectId = useId()
  const errorId = `${selectId}-error`

  return (
    <div className="lesson-selector">
      <label htmlFor={selectId}>{label}</label>
      <select
        id={selectId}
        value={selectedLessonId === null ? '' : String(selectedLessonId)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          const value = event.target.value
          // HTML gives text; the API needs a whole number (or null for none).
          onChange(value === '' ? null : Number(value))
        }}
      >
        <option value="">{emptyOptionLabel}</option>
        {lessons.map((lesson) => (
          <option key={lesson.id} value={String(lesson.id)}>
            {lesson.position}. {lesson.title} ({lesson.level}, {lesson.vocabulary_count} words)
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
