import type { VocabularyItem } from '../api/types'
import { VocabularyCard } from './VocabularyCard'

interface VocabularyListProps {
  words: VocabularyItem[]
  showLesson: boolean
}

export function VocabularyList({ words, showLesson }: VocabularyListProps) {
  return (
    <ul className="vocab-list">
      {words.map((word) => (
        <VocabularyCard key={word.id} word={word} showLesson={showLesson} />
      ))}
    </ul>
  )
}
