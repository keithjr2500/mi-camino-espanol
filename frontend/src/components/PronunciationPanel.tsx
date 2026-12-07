import type { PronunciationState } from '../hooks/usePronunciation'
import { AudioPlayer } from './AudioPlayer'

interface PronunciationPanelProps {
  state: PronunciationState
}

// Shows the current pronunciation: generating, ready (with a player) or failed.
export function PronunciationPanel({ state }: PronunciationPanelProps) {
  if (state.status === 'idle') {
    return <p className="status">Choose "Listen" on a word to hear it.</p>
  }

  const spanish = (
    <span lang="es" className="pronunciation-word">
      {state.word.spanish}
    </span>
  )

  if (state.status === 'loading') {
    return (
      <p className="status" role="status">
        Creating pronunciation for {spanish}...
      </p>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="status status-error" role="alert">
        <p>
          Could not create a pronunciation for {spanish}. {state.message}
        </p>
      </div>
    )
  }

  return (
    <div className="pronunciation-ready">
      <p role="status">Pronunciation of {spanish} is ready.</p>
      <AudioPlayer
        key={state.audio.id}
        audio={state.audio.audio}
        contentType={state.audio.contentType}
        fileName={`pronunciation-${state.audio.id}.mp3`}
        label={`Pronunciation of "${state.word.spanish}"`}
      />
    </div>
  )
}
