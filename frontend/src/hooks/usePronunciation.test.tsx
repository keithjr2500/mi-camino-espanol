import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { deferred, generatedAudioBody, jsonResponse, makeWord } from '../test/helpers'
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
})
