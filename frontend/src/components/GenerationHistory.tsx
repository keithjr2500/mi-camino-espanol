import type { GenerationHistoryItem, GenerationStats } from '../api/types'

interface GenerationStatsViewProps {
  stats: GenerationStats
}

export function GenerationStatsView({ stats }: GenerationStatsViewProps) {
  return (
    <dl className="generation-stats">
      <div>
        <dt>Total pronunciations</dt>
        <dd>{stats.totalGenerations}</dd>
      </div>
      <div>
        <dt>Most used voice</dt>
        <dd>{stats.mostUsedVoice ?? 'None yet'}</dd>
      </div>
    </dl>
  )
}

interface GenerationHistoryListProps {
  items: GenerationHistoryItem[]
}

function formatSize(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
}

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString()
}

// Most recent pronunciations, newest first (Flask returns at most 20).
export function GenerationHistoryList({ items }: GenerationHistoryListProps) {
  if (items.length === 0) {
    return <p className="status">No pronunciations yet.</p>
  }
  return (
    <ol className="generation-history">
      {items.map((item) => (
        <li key={item.id}>
          <span lang="es" className="history-text">
            {item.text}
          </span>{' '}
          <span className="history-meta">
            {item.voiceId} · {formatSize(item.size)} ·{' '}
            {item.createdAt === null ? (
              'Unknown time'
            ) : (
              <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
            )}
          </span>
        </li>
      ))}
    </ol>
  )
}
