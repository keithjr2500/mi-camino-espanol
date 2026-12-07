import { useCallback, useState } from 'react'
import { getHistory, getLessons, getStats, getVocabulary } from './api/client'
import type { VocabularyItem } from './api/types'
import { GenerationHistoryList, GenerationStatsView } from './components/GenerationHistory'
import { LessonSelector } from './components/LessonSelector'
import { PronunciationPanel } from './components/PronunciationPanel'
import { StatusMessage } from './components/StatusMessage'
import { VocabularyForm } from './components/VocabularyForm'
import { VocabularyList } from './components/VocabularyList'
import { useApiRequest } from './hooks/useApiRequest'
import { usePronunciation } from './hooks/usePronunciation'

function App() {
  // null means "All lessons".
  const [lessonId, setLessonId] = useState<number | null>(null)
  // The most recently created word, used for the confirmation message.
  const [lastCreated, setLastCreated] = useState<VocabularyItem | null>(null)

  // getLessons never changes, so lessons load once when the page opens.
  const lessons = useApiRequest(getLessons)

  // useCallback makes a new function only when lessonId changes.
  // A new function tells useApiRequest to start a new request.
  const loadVocabulary = useCallback(
    (signal: AbortSignal) => getVocabulary(lessonId, signal),
    [lessonId],
  )
  const vocabulary = useApiRequest(loadVocabulary)

  // Pronunciation history and statistics load once, then refresh after each
  // new pronunciation. If they fail, only their own section shows an error.
  const history = useApiRequest(getHistory)
  const stats = useApiRequest(getStats)
  const { refresh: refreshHistory } = history
  const { refresh: refreshStats } = stats
  const handleGenerated = useCallback(() => {
    refreshHistory()
    refreshStats()
  }, [refreshHistory, refreshStats])
  const pronunciation = usePronunciation(handleGenerated)

  function handleCreated(word: VocabularyItem) {
    setLastCreated(word)
    // Reload the current view (same filter) and the lesson word counts,
    // keeping the current data on screen until the new data arrives.
    vocabulary.refresh()
    lessons.refresh()
  }

  // Worked out during render, so it always matches the current filter.
  let createdNotice: string | null = null
  if (lastCreated !== null) {
    const lessonName = lastCreated.lesson_title ?? `lesson ${lastCreated.lesson_id}`
    createdNotice = `Added "${lastCreated.spanish}" to ${lessonName}.`
    if (lessonId !== null && lastCreated.lesson_id !== lessonId) {
      createdNotice +=
        ' It is not shown below because the list is filtered to a different lesson.' +
        ' Choose that lesson or "All lessons" to see it.'
    }
  }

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

      {lessons.state.status === 'success' && (
        <section aria-label="Add vocabulary">
          <VocabularyForm
            lessons={lessons.state.data}
            defaultLessonId={lessonId}
            onCreated={handleCreated}
          />
          {createdNotice && (
            <p className="notice" role="status">
              {createdNotice}
            </p>
          )}
        </section>
      )}

      <section aria-label="Pronunciation" className="pronunciation-panel">
        <PronunciationPanel state={pronunciation.state} />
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
          <VocabularyList
            words={vocabulary.state.data}
            showLesson={lessonId === null}
            listen={{
              onListen: (word) => void pronunciation.listen(word),
              pending: pronunciation.pending,
              activeWordId:
                pronunciation.state.status === 'loading' ? pronunciation.state.word.id : null,
            }}
          />
        )}
      </section>

      <section aria-label="Pronunciation history">
        <h2>Pronunciation history</h2>
        {stats.state.status === 'loading' && (
          <StatusMessage kind="loading" message="Loading statistics..." />
        )}
        {stats.state.status === 'error' && (
          <StatusMessage kind="error" message={stats.state.error.message} onRetry={stats.retry} />
        )}
        {stats.state.status === 'success' && <GenerationStatsView stats={stats.state.data} />}

        {history.state.status === 'loading' && (
          <StatusMessage kind="loading" message="Loading history..." />
        )}
        {history.state.status === 'error' && (
          <StatusMessage kind="error" message={history.state.error.message} onRetry={history.retry} />
        )}
        {history.state.status === 'success' && <GenerationHistoryList items={history.state.data} />}
      </section>
    </main>
  )
}

export default App
