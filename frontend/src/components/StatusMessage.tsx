interface StatusMessageProps {
  kind: 'loading' | 'empty' | 'error'
  message: string
  onRetry?: () => void
}

export function StatusMessage({ kind, message, onRetry }: StatusMessageProps) {
  return (
    <div className={`status status-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
