import type { VocabularyItem } from '../api/types'

interface VocabularyCardProps {
  word: VocabularyItem
  showLesson: boolean
}

export function VocabularyCard({ word, showLesson }: VocabularyCardProps) {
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
    </li>
  )
}
