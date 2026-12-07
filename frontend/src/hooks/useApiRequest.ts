import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/errors'

// A request is always in exactly one of these three states.
// "Empty" is not a separate state: it is success with an empty list.
export type RequestState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: ApiError }

type Finished<T> = Exclude<RequestState<T>, { status: 'loading' }>

// A finished result, labelled with the request that produced it.
interface StoredResult<T> {
  load: (signal: AbortSignal) => Promise<T>
  attempt: number
  outcome: Finished<T>
}

// Runs `load` when the component appears and again whenever `load` changes.
// `load` must be stable: a module function, or one wrapped in useCallback.
export function useApiRequest<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<StoredResult<T> | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function run() {
      let outcome: Finished<T>
      try {
        outcome = { status: 'success', data: await load(controller.signal) }
      } catch (error) {
        const apiError =
          error instanceof ApiError
            ? error
            : new ApiError('unexpected', 'Something went wrong while loading data.')
        outcome = { status: 'error', error: apiError }
      }
      // A replaced or cancelled request must never overwrite newer data.
      if (!controller.signal.aborted) {
        setResult({ load, attempt, outcome })
      }
    }

    void run()

    // Cleanup runs before the next request starts and when the component goes away.
    return () => controller.abort()
  }, [load, attempt])

  // Changing `attempt` re-runs the effect, which sends the request again.
  const retry = useCallback(() => setAttempt((count) => count + 1), [])

  // Loading is worked out during render: if the stored result belongs to an
  // older request (a different lesson or an earlier attempt), we are loading.
  const isCurrent = result !== null && result.load === load && result.attempt === attempt
  const state: RequestState<T> = isCurrent ? result.outcome : { status: 'loading' }

  return { state, retry }
}
