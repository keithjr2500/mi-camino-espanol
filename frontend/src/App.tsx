import { useCallback, useState } from 'react'
import { getLessons, getVocabulary } from './api/client'
import { LessonSelector } from './components/LessonSelector'
import { StatusMessage } from './components/StatusMessage'
import { VocabularyList } from './components/VocabularyList'
import { useApiRequest } from './hooks/useApiRequest'

function App() {
  // null means "All lessons".
  const [lessonId, setLessonId] = useState<number | null>(null)

  // getLessons never changes, so lessons load once when the page opens.
  const lessons = useApiRequest(getLessons)

  // useCallback makes a new function only when lessonId changes.
  // A new function tells useApiRequest to start a new request.
  const loadVocabulary = useCallback(
    (signal: AbortSignal) => getVocabulary(lessonId, signal),
    [lessonId],
  )
  const vocabulary = useApiRequest(loadVocabulary)

  return (
    <main className="app">
      <header>
        <h1 lang="es">Mi Camino Español</h1>
        <p>Vocabulary</p>
      </header>

      <section aria-label="Lesson filter">
        {lessons.state.status === 'loading' && (
          <StatusMessage kind="loading" message="Loading lessons..." />
        )}
        {lessons.state.status === 'error' && (
          <StatusMessage
            kind="error"
            message={lessons.state.error.message}
            onRetry={lessons.retry}
          />
        )}
        {lessons.state.status === 'success' && (
          <LessonSelector
            lessons={lessons.state.data}
            selectedLessonId={lessonId}
            onChange={setLessonId}
          />
        )}
      </section>

      <section aria-label="Vocabulary">
        {vocabulary.state.status === 'loading' && (
          <StatusMessage kind="loading" message="Loading vocabulary..." />
        )}
        {vocabulary.state.status === 'error' && (
          <StatusMessage
            kind="error"
            message={vocabulary.state.error.message}
            onRetry={vocabulary.retry}
          />
        )}
        {vocabulary.state.status === 'success' && vocabulary.state.data.length === 0 && (
          <StatusMessage kind="empty" message="No vocabulary found for this selection." />
        )}
        {vocabulary.state.status === 'success' && vocabulary.state.data.length > 0 && (
          <VocabularyList words={vocabulary.state.data} showLesson={lessonId === null} />
        )}
      </section>
    </main>
  )
}

export default App
