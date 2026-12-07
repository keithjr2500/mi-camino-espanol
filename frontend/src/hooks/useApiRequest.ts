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
  // `attempt` counts reloads. `keepData` says whether the current data may stay
  // on screen while the reload runs (true for refresh, false for retry).
  const [reload, setReload] = useState({ attempt: 0, keepData: false })
  const [result, setResult] = useState<StoredResult<T> | null>(null)
  const { attempt } = reload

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

  // retry: load again and show "loading" meanwhile (used after an error).
  const retry = useCallback(() => setReload((r) => ({ attempt: r.attempt + 1, keepData: false })), [])
  // refresh: load again but keep showing the current data until the new data
  // arrives (used after creating a word, so the page does not flash).
  const refresh = useCallback(() => setReload((r) => ({ attempt: r.attempt + 1, keepData: true })), [])

  // Worked out during render:
  // - a result for this exact request is shown as it is;
  // - during a refresh, the previous successful data for the SAME `load`
  //   (same lesson) stays visible;
  // - anything else (a different lesson, a retry) shows "loading".
  const isCurrent = result !== null && result.load === load && result.attempt === attempt
  const canKeepData =
    reload.keepData && result !== null && result.load === load && result.outcome.status === 'success'

  let state: RequestState<T> = { status: 'loading' }
  if (isCurrent || canKeepData) {
    state = result.outcome
  }

  return { state, retry, refresh }
}
