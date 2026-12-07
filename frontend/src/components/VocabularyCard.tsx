import type { VocabularyItem } from '../api/types'

// Shared by every card: one pronunciation request at a time, so while any
// request is pending (`pending`) every Listen button is disabled.
export interface ListenControls {
  onListen: (word: VocabularyItem) => void
  pending: boolean
  activeWordId: number | null // the word being generated, if any
}

interface VocabularyCardProps {
  word: VocabularyItem
  showLesson: boolean
  listen?: ListenControls
}

export function VocabularyCard({ word, showLesson, listen }: VocabularyCardProps) {
  const isActive = listen?.pending === true && listen.activeWordId === word.id

  return (
    <li className="vocab-card">
      <p className="vocab-spanish" lang="es">
        {word.spanish}
      </p>
      <p className="vocab-english">{word.english}</p>
      {word.gender !== null && <p className="vocab-gender">{word.gender}</p>}
      {word.example !== null && (
        <p className="vocab-example" lang="es">
          {word.example}
        </p>
      )}
      {showLesson && word.lesson_title !== null && (
        <p className="vocab-lesson">{word.lesson_title}</p>
      )}
      {listen && (
        <button
          type="button"
          className="listen-button"
          disabled={listen.pending}
          aria-label={`Listen to "${word.spanish}"`}
          onClick={() => listen.onListen(word)}
        >
          {isActive ? 'Creating...' : 'Listen'}
        </button>
      )}
    </li>
  )
}
