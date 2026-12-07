import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deferred, generatedAudioBody, jsonResponse, makeWord } from '../test/helpers'
import { REQUEST_TIMEOUT_MS } from '../api/client'
import { usePronunciation } from './usePronunciation'

function stubFetch(fake: () => Promise<Response>) {
  const fetchMock = vi.fn((_url: string, _init?: RequestInit) => fake())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('usePronunciation', () => {
  it('starts only one request even if listen is called twice before React re-renders', async () => {
    const response = deferred<Response>()
    const fetchMock = stubFetch(() => response.promise)
    const onGenerated = vi.fn()
    const { result } = renderHook(() => usePronunciation(onGenerated))

    await act(async () => {
      void result.current.listen(makeWord())
      void result.current.listen(makeWord({ id: 2, spanish: 'adiós' }))
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.current.pending).toBe(true)

    await act(async () => {
      response.resolve(jsonResponse(generatedAudioBody()))
    })
    expect(result.current.state).toMatchObject({ status: 'ready', word: { spanish: 'hola' } })
    expect(onGenerated).toHaveBeenCalledTimes(1)
    expect(result.current.pending).toBe(false)
  })

  it('ignores an answer that arrives after the component is gone', async () => {
    const response = deferred<Response>()
    const fetchMock = stubFetch(() => response.promise)
    const onGenerated = vi.fn()
    const { result, unmount } = renderHook(() => usePronunciation(onGenerated))

    await act(async () => {
      void result.current.listen(makeWord())
    })
    unmount()
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true)

    await act(async () => {
      response.resolve(jsonResponse(generatedAudioBody()))
    })
    expect(onGenerated).not.toHaveBeenCalled()
  })

  it('allows a new request after a failure, only when the user asks', async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ error: 'x' }, 502))
    const { result } = renderHook(() => usePronunciation(vi.fn()))

    await act(async () => {
      await result.current.listen(makeWord())
    })
    expect(result.current.state).toMatchObject({ status: 'error' })
    expect(fetchMock).toHaveBeenCalledTimes(1) // no automatic retry

    await act(async () => {
      await result.current.listen(makeWord())
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  describe('after the 30-second request timeout', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('releases the Listen controls, warns about server-side audio and does not retry', async () => {
      // Like the real fetch(): never answers, but rejects when its signal is aborted.
      const fetchMock = vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true })
          }),
      )
      vi.stubGlobal('fetch', fetchMock)
      const onGenerated = vi.fn()
      const { result } = renderHook(() => usePronunciation(onGenerated))

      await act(async () => {
        void result.current.listen(makeWord())
      })
      expect(result.current.pending).toBe(true)

      await act(async () => {
        await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS)
      })

      expect(result.current.pending).toBe(false) // every Listen button is enabled again
      expect(result.current.state).toMatchObject({ status: 'error', word: { spanish: 'hola' } })
      const message = result.current.state.status === 'error' ? result.current.state.message : ''
      expect(message).toContain('did not respond within 30 seconds')
      expect(message).toContain('The audio may still have been created on the server.')
      expect(onGenerated).not.toHaveBeenCalled()

      await act(async () => {
        await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS)
      })
      expect(fetchMock).toHaveBeenCalledTimes(1) // no automatic retry
      expect(vi.getTimerCount()).toBe(0)
    })
  })
})
