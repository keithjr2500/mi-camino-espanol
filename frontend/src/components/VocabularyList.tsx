import type { VocabularyItem } from '../api/types'
import { VocabularyCard, type ListenControls } from './VocabularyCard'

interface VocabularyListProps {
  words: VocabularyItem[]
  showLesson: boolean
  // Optional: without it the cards show no Listen button.
  listen?: ListenControls
}

export function VocabularyList({ words, showLesson, listen }: VocabularyListProps) {
  return (
    <ul className="vocab-list">
      {words.map((word) => (
        <VocabularyCard key={word.id} word={word} showLesson={showLesson} listen={listen} />
      ))}
    </ul>
  )
}
