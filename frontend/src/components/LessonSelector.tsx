import { useId } from 'react'
import type { Lesson } from '../api/types'

interface LessonSelectorProps {
  lessons: Lesson[]
  selectedLessonId: number | null
  onChange: (lessonId: number | null) => void
  includeAllOption?: boolean
}

export function LessonSelector({
  lessons,
  selectedLessonId,
  onChange,
  includeAllOption = true,
}: LessonSelectorProps) {
  const selectId = useId()

  return (
    <div className="lesson-selector">
      <label htmlFor={selectId}>Lesson</label>
      <select
        id={selectId}
        value={selectedLessonId === null ? '' : String(selectedLessonId)}
        onChange={(event) => {
          const value = event.target.value
          onChange(value === '' ? null : Number(value))
        }}
      >
        {includeAllOption && <option value="">All lessons</option>}
        {lessons.map((lesson) => (
          <option key={lesson.id} value={String(lesson.id)}>
            {lesson.position}. {lesson.title} ({lesson.level}, {lesson.vocabulary_count} words)
          </option>
        ))}
      </select>
    </div>
  )
}
