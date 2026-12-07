import { useEffect, useRef, useState } from 'react'
import { formatTime } from '../audio/pronunciation'

interface AudioPlayerProps {
  audio: Uint8Array<ArrayBuffer>
  contentType: string
  fileName: string
  // Accessible name for the player, for example 'Pronunciation of "hola"'.
  label: string
}

// Plays audio bytes with play/pause, progress, time and a download button.
//
// Give it a `key` that changes with the audio (for example the generation id):
// React then mounts a fresh player, so time and duration start from zero.
//
// Resource rules:
// - The Blob URL is created inside an effect and revoked in its cleanup, so it
//   is released when the player is removed or the audio changes (and React's
//   development double-mount cannot leave a revoked URL in use).
// - Every audio event listener added in the effect is removed in its cleanup.
// - The download button makes its own short-lived Blob URL and revokes it
//   right after the click (the browser has already resolved it by then).
export function AudioPlayer({ audio, contentType, fileName, label }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playError, setPlayError] = useState<string | null>(null)

  useEffect(() => {
    const element = audioRef.current
    if (element === null) return

    const url = URL.createObjectURL(new Blob([audio], { type: contentType }))
    element.src = url

    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(element.duration) ? element.duration : 0)
    }
    const handleTimeUpdate = () => setCurrentTime(element.currentTime)
    const handlePlay = () => setPlaying(true)
    const handlePause = () => setPlaying(false)
    const handleEnded = () => {
      setPlaying(false)
      setCurrentTime(0)
    }

    element.addEventListener('loadedmetadata', handleLoadedMetadata)
    element.addEventListener('timeupdate', handleTimeUpdate)
    element.addEventListener('play', handlePlay)
    element.addEventListener('pause', handlePause)
    element.addEventListener('ended', handleEnded)

    return () => {
      element.removeEventListener('loadedmetadata', handleLoadedMetadata)
      element.removeEventListener('timeupdate', handleTimeUpdate)
      element.removeEventListener('play', handlePlay)
      element.removeEventListener('pause', handlePause)
      element.removeEventListener('ended', handleEnded)
      element.pause()
      element.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
  }, [audio, contentType])

  function togglePlayback() {
    const element = audioRef.current
    if (element === null) return
    if (!element.paused) {
      element.pause()
      return
    }
    setPlayError(null)
    // play() returns a promise that rejects if the browser refuses to play
    // (for example an autoplay rule or an unsupported file).
    element.play().catch(() => {
      setPlaying(false)
      setPlayError('The browser could not play this audio. You can still download it.')
    })
  }

  function download() {
    const url = URL.createObjectURL(new Blob([audio], { type: contentType }))
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="audio-player" role="group" aria-label={label}>
      {/* Hidden native element; the buttons below are the visible controls. */}
      <audio ref={audioRef} preload="metadata" />
      <button type="button" onClick={togglePlayback}>
        {playing ? 'Pause' : 'Play'}
      </button>
      <progress
        aria-label="Playback progress"
        max={duration > 0 ? duration : 1}
        value={duration > 0 ? Math.min(currentTime, duration) : 0}
      />
      <span className="audio-time">
        {formatTime(currentTime)} / {formatTime(duration)}
      </span>
      <button type="button" onClick={download}>
        Download MP3
      </button>
      {playError && (
        <p className="field-error" role="alert">
          {playError}
        </p>
      )}
    </div>
  )
}
