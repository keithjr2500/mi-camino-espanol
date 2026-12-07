import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FAKE_AUDIO } from '../test/helpers'
import { AudioPlayer } from './AudioPlayer'

function renderPlayer(audio = FAKE_AUDIO, key = 1) {
  return render(
    <AudioPlayer
      key={key}
      audio={audio}
      contentType="audio/mpeg"
      fileName={`pronunciation-${key}.mp3`}
      label='Pronunciation of "hola"'
    />,
  )
}

function audioElement(): HTMLAudioElement {
  const element = document.querySelector('audio')
  if (!element) throw new Error('audio element not found')
  return element
}

// jsdom has no real media engine, so tests set these values by hand.
function setMediaValue(element: HTMLAudioElement, name: 'duration' | 'currentTime' | 'paused', value: unknown) {
  Object.defineProperty(element, name, { configurable: true, value })
}

function fire(element: HTMLAudioElement, type: string) {
  act(() => {
    element.dispatchEvent(new Event(type))
  })
}

describe('AudioPlayer', () => {
  it('plays the audio from one Blob URL and revokes it when removed', () => {
    const { unmount } = renderPlayer()

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob
    expect(blob.type).toBe('audio/mpeg')
    expect(blob.size).toBe(FAKE_AUDIO.length)
    const url = vi.mocked(URL.createObjectURL).mock.results[0].value as string
    expect(audioElement().getAttribute('src')).toBe(url)
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()

    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(url)
  })

  it('releases the old URL when new audio replaces it', () => {
    const { rerender } = renderPlayer(FAKE_AUDIO, 1)
    const firstUrl = vi.mocked(URL.createObjectURL).mock.results[0].value as string

    rerender(
      <AudioPlayer key={2} audio={new Uint8Array([1, 2, 3])} contentType="audio/mpeg" fileName="b.mp3" label="b" />,
    )

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(firstUrl)
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2)
    const secondUrl = vi.mocked(URL.createObjectURL).mock.results[1].value as string
    expect(audioElement().getAttribute('src')).toBe(secondUrl)
  })

  it('removes every event listener it added', () => {
    const added = vi.spyOn(HTMLMediaElement.prototype, 'addEventListener')
    const removed = vi.spyOn(HTMLMediaElement.prototype, 'removeEventListener')
    const { unmount } = renderPlayer()
    // React adds its own media listeners with a third argument (capture: false)
    // and lets them go with the element; the player's own calls have two.
    const own = (calls: unknown[][]) => calls.filter((call) => call.length === 2)
    const ownAdded = own(added.mock.calls)
    expect(ownAdded.map(([type]) => type).sort()).toEqual(
      ['ended', 'loadedmetadata', 'pause', 'play', 'timeupdate'],
    )
    expect(own(removed.mock.calls)).toEqual([])

    unmount()

    expect(own(removed.mock.calls)).toEqual(expect.arrayContaining(ownAdded))
    expect(own(removed.mock.calls)).toHaveLength(ownAdded.length)
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
  })

  it('plays and pauses, following the audio element events', () => {
    renderPlayer()
    const element = audioElement()
    setMediaValue(element, 'paused', true)

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1)
    fire(element, 'play')
    setMediaValue(element, 'paused', false)

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledTimes(1)
    fire(element, 'pause')
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy()
  })

  it('shows a message when the browser refuses to play', async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(new DOMException('blocked', 'NotAllowedError'))
    renderPlayer()
    setMediaValue(audioElement(), 'paused', true)

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))

    expect((await screen.findByRole('alert')).textContent).toBe(
      'The browser could not play this audio. You can still download it.',
    )
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy()
  })

  it('shows progress, current time and duration', () => {
    renderPlayer()
    const element = audioElement()
    const progress = screen.getByLabelText('Playback progress') as HTMLProgressElement
    expect(screen.getByText('0:00 / 0:00')).toBeTruthy()

    setMediaValue(element, 'duration', 2.5)
    fire(element, 'loadedmetadata')
    setMediaValue(element, 'currentTime', 1.2)
    fire(element, 'timeupdate')

    expect(screen.getByText('0:01 / 0:02')).toBeTruthy()
    expect(progress.max).toBe(2.5)
    expect(progress.value).toBe(1.2)

    fire(element, 'ended')
    expect(screen.getByText('0:00 / 0:02')).toBeTruthy()
  })

  it('treats an unknown duration as zero', () => {
    renderPlayer()
    const element = audioElement()
    setMediaValue(element, 'duration', Number.POSITIVE_INFINITY)
    fire(element, 'loadedmetadata')
    expect(screen.getByText('0:00 / 0:00')).toBeTruthy()
  })

  it('downloads the MP3 through a short-lived URL that is revoked right away', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('pronunciation-1.mp3')
      expect(this.isConnected).toBe(true)
    })
    renderPlayer()

    fireEvent.click(screen.getByRole('button', { name: 'Download MP3' }))

    expect(click).toHaveBeenCalledTimes(1)
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2)
    const downloadUrl = vi.mocked(URL.createObjectURL).mock.results[1].value as string
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(downloadUrl)
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
