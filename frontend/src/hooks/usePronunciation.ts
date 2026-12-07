import { useCallback, useEffect, useRef, useState } from 'react'
import { generateSpeech } from '../api/client'
import { DEFAULT_VOICE, type GeneratedAudio, type VocabularyItem } from '../api/types'
import { describePronunciationError } from '../audio/pronunciation'

export type PronunciationState =
  | { status: 'idle' }
  | { status: 'loading'; word: VocabularyItem }
  | { status: 'ready'; word: VocabularyItem; audio: GeneratedAudio }
  | { status: 'error'; word: VocabularyItem; message: string }

// Generates one pronunciation at a time.
//
// - While a request is pending, listen() does nothing: only one paid Polly
//   request can run, and the UI disables every Listen button meanwhile.
// - Every request gets an id. A response is used only if its request is still
//   the current one, so an obsolete answer can never replace newer state.
// - Leaving the page aborts the request. That only stops the browser from
//   waiting: Flask may still finish, call Polly and save history (and AWS may
//   still charge for it).
// - A failed request is never retried automatically.
export function usePronunciation(onGenerated: () => void) {
  const [state, setState] = useState<PronunciationState>({ status: 'idle' })
  const current = useRef<{ id: number; controller: AbortController } | null>(null)
  const nextId = useRef(0)

  useEffect(() => {
    return () => {
      current.current?.controller.abort()
      current.current = null
    }
  }, [])

  const listen = useCallback(
    async (word: VocabularyItem) => {
      if (current.current !== null) {
        return // one request at a time
      }
      nextId.current += 1
      const request = { id: nextId.current, controller: new AbortController() }
      current.current = request
      // Is this request still the one the page is waiting for?
      const isCurrent = () => current.current === request && !request.controller.signal.aborted

      setState({ status: 'loading', word })
      try {
        const audio = await generateSpeech(
          { vocabularyId: word.id, voiceId: DEFAULT_VOICE },
          request.controller.signal,
        )
        if (!isCurrent()) return
        setState({ status: 'ready', word, audio })
        onGenerated()
      } catch (error) {
        if (!isCurrent()) return
        setState({ status: 'error', word, message: describePronunciationError(error) })
      } finally {
        if (current.current === request) {
          current.current = null
        }
      }
    },
    [onGenerated],
  )

  return { state, listen, pending: state.status === 'loading' }
}
