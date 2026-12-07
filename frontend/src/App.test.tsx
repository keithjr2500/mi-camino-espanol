import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { API_BASE_URL } from './api/client'
import { deferred, generatedAudioBody, jsonResponse, makeLesson, makeWord } from './test/helpers'

type Route = () => Promise<Response>

// Pronunciation history and statistics answer "nothing yet" unless a test
// supplies its own routes for them.
const DEFAULT_ROUTES: Record<string, Route> = {
  '/api/history': async () => jsonResponse([]),
  '/api/stats': async () => jsonResponse({ totalGenerations: 0, mostUsedVoice: null }),
}

// A fake Flask API: each route returns whatever the test chooses, and any
// other request fails. Keys are a path for GET ('/api/lessons') or
// 'METHOD path' for anything else ('POST /api/vocabulary'). It deliberately
// ignores AbortSignal, so the stale-response test proves that the hook itself
// discards old responses.
function stubApi(testRoutes: Record<string, Route>) {
  const routes = { ...DEFAULT_ROUTES, ...testRoutes }
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    const path = url.replace(API_BASE_URL, '')
    const method = init?.method ?? 'GET'
    const key = method === 'GET' ? path : `${method} ${path}`
    return Object.hasOwn(routes, key)
      ? routes[key]()
      : Promise.reject(new TypeError(`No fake route for ${method} ${url}`))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

// The AbortSignal that the app passed to fetch for a given path.
function signalFor(fetchMock: ReturnType<typeof stubApi>, path: string): AbortSignal {
  const call = fetchMock.mock.calls.find(([url]) => url === `${API_BASE_URL}${path}`)
  const signal = call?.[1]?.signal
  if (!signal) throw new Error(`No request with a signal was made for ${path}`)
  return signal
}

const neverAnswers: Route = () => new Promise<Response>(() => {})

const lessons = [makeLesson(), makeLesson({ id: 2, title: 'Numbers', position: 2 })]

describe('App', () => {
  it('shows loading messages, then the lessons and vocabulary', async () => {
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([makeWord()]),
    })
    render(<App />)

    expect(screen.getByText('Loading lessons...')).toBeTruthy()
    expect(screen.getByText('Loading vocabulary...')).toBeTruthy()

    expect(await screen.findByText('hola')).toBeTruthy()
    const filter = screen.getByLabelText('Lesson')
    expect(within(filter).getAllByRole('option')).toHaveLength(3) // "All lessons" + 2 lessons
    expect(screen.getByRole('heading', { name: 'Mi Camino Español' })).toBeTruthy()
  })

  it('shows an empty message when there is no vocabulary', async () => {
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([]),
    })
    render(<App />)

    expect(await screen.findByText('No vocabulary found for this selection.')).toBeTruthy()
  })

  it('shows an error alert and recovers after Try again', async () => {
    let databaseDown = true
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () =>
        databaseDown ? jsonResponse({ error: 'Database offline.' }, 503) : jsonResponse([makeWord()]),
    })
    render(<App />)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('temporarily unavailable')

    databaseDown = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('hola')).toBeTruthy()
  })

  it('never shows the text of a server error on the page', async () => {
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () =>
        jsonResponse({ error: 'password=FAKE-SECRET-VALUE at /srv/app/db.py' }, 500),
    })
    render(<App />)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('The server had a problem loading data')
    expect(document.body.textContent).not.toContain('FAKE-SECRET-VALUE')
  })

  it('still shows all vocabulary when the lessons request fails', async () => {
    stubApi({
      '/api/lessons': async () => {
        throw new TypeError('Failed to fetch')
      },
      '/api/vocabulary': async () => jsonResponse([makeWord()]),
    })
    render(<App />)

    expect(await screen.findByText('hola')).toBeTruthy()
    expect((await screen.findByRole('alert')).textContent).toContain('CORS')
  })

  // Cancellation: the old request is told to stop.
  it('cancels the previous vocabulary request when the lesson changes', async () => {
    const fetchMock = stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([makeWord()]),
      '/api/vocabulary?lesson_id=1': neverAnswers,
      '/api/vocabulary?lesson_id=2': neverAnswers,
    })
    render(<App />)

    const select = await screen.findByLabelText('Lesson')
    fireEvent.change(select, { target: { value: '1' } })
    fireEvent.change(select, { target: { value: '2' } })

    expect(signalFor(fetchMock, '/api/vocabulary?lesson_id=1').aborted).toBe(true)
    expect(signalFor(fetchMock, '/api/vocabulary?lesson_id=2').aborted).toBe(false)
  })

  it('cancels pending requests when the page is closed', () => {
    const fetchMock = stubApi({ '/api/lessons': neverAnswers, '/api/vocabulary': neverAnswers })
    const { unmount } = render(<App />)

    unmount()

    expect(signalFor(fetchMock, '/api/lessons').aborted).toBe(true)
    expect(signalFor(fetchMock, '/api/vocabulary').aborted).toBe(true)
  })

  // Stale-response protection: even if an old response still arrives, it is ignored.
  it('ignores a slow response for a lesson that is no longer selected', async () => {
    const slowLessonOne = deferred<Response>()
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([makeWord()]),
      '/api/vocabulary?lesson_id=1': () => slowLessonOne.promise,
      '/api/vocabulary?lesson_id=2': async () =>
        jsonResponse([makeWord({ id: 9, lesson_id: 2, spanish: 'dos', english: 'two' })]),
    })
    render(<App />)

    const select = await screen.findByLabelText('Lesson')
    fireEvent.change(select, { target: { value: '1' } }) // slow request starts
    fireEvent.change(select, { target: { value: '2' } }) // user changes their mind
    expect(await screen.findByText('dos')).toBeTruthy()

    // Lesson 1's response finally arrives, after lesson 2's.
    await act(async () => {
      slowLessonOne.resolve(jsonResponse([makeWord({ spanish: 'tarde', english: 'late' })]))
    })

    expect(screen.queryByText('tarde')).toBeNull()
    expect(screen.getByText('dos')).toBeTruthy()
  })

  // ---- Creating vocabulary -------------------------------------------------

  // Returns each response in turn; the last one repeats.
  function inTurn(...responses: Array<() => Promise<Response>>): Route {
    let call = 0
    return () => responses[Math.min(call++, responses.length - 1)]()
  }

  function fillForm(lesson: string, spanish: string, english: string) {
    fireEvent.change(screen.getByLabelText('Add to lesson'), { target: { value: lesson } })
    fireEvent.change(screen.getByLabelText('Spanish word'), { target: { value: spanish } })
    fireEvent.change(screen.getByLabelText('English translation'), { target: { value: english } })
    fireEvent.click(screen.getByRole('button', { name: 'Add word' }))
  }

  const adios = makeWord({ id: 97, spanish: 'adiós', english: 'goodbye', example: null })
  const dos = makeWord({ id: 98, lesson_id: 2, lesson_title: 'Numbers', spanish: 'dos', english: 'two' })

  it('adds a word, refreshes the list and lesson counts, and keeps the filter', async () => {
    const fetchMock = stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([makeWord()]),
      '/api/vocabulary?lesson_id=1': inTurn(
        async () => jsonResponse([makeWord()]),
        async () => jsonResponse([makeWord(), adios]),
      ),
      'POST /api/vocabulary': async () => jsonResponse(adios, 201),
    })
    render(<App />)

    const filter = await screen.findByLabelText('Lesson')
    fireEvent.change(filter, { target: { value: '1' } })
    expect(await screen.findByText('hola')).toBeTruthy()

    fillForm('1', 'adiós', 'goodbye')

    expect(await screen.findByText('adiós')).toBeTruthy()
    expect(screen.getByText('Added "adiós" to Greetings and Introductions.')).toBeTruthy()
    expect((filter as HTMLSelectElement).value).toBe('1')

    const calls = fetchMock.mock.calls.map(([url, init]) => `${init?.method ?? 'GET'} ${url.replace(API_BASE_URL, '')}`)
    expect(calls.filter((c) => c === 'POST /api/vocabulary')).toHaveLength(1)
    expect(calls.filter((c) => c === 'GET /api/vocabulary?lesson_id=1')).toHaveLength(2)
    expect(calls.filter((c) => c === 'GET /api/lessons')).toHaveLength(2)
  })

  it('tells the user when the new word belongs to a lesson outside the filter', async () => {
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([makeWord()]),
      '/api/vocabulary?lesson_id=1': async () => jsonResponse([makeWord()]),
      '/api/vocabulary?lesson_id=2': async () => jsonResponse([dos]),
      'POST /api/vocabulary': async () => jsonResponse(dos, 201),
    })
    render(<App />)

    const filter = await screen.findByLabelText('Lesson')
    fireEvent.change(filter, { target: { value: '1' } })
    expect(await screen.findByText('hola')).toBeTruthy()

    fillForm('2', 'dos', 'two')

    const notice = await screen.findByText(/^Added "dos" to Numbers\./)
    expect(notice.textContent).toContain('not shown below because the list is filtered')
    expect(screen.queryByText('dos')).toBeNull() // no card for it in lesson 1
    expect((filter as HTMLSelectElement).value).toBe('1')

    // Choosing that lesson shows the word, and the notice no longer says it is hidden.
    fireEvent.change(filter, { target: { value: '2' } })
    expect(await screen.findByText('dos')).toBeTruthy()
    expect(screen.getByText('Added "dos" to Numbers.')).toBeTruthy()
  })

  it('keeps the current list on screen while it refreshes after a save', async () => {
    const refreshed = deferred<Response>()
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': inTurn(async () => jsonResponse([makeWord()]), () => refreshed.promise),
      'POST /api/vocabulary': async () => jsonResponse(adios, 201),
    })
    render(<App />)
    expect(await screen.findByText('hola')).toBeTruthy()

    fillForm('1', 'adiós', 'goodbye')
    expect(await screen.findByText(/^Added "adiós"/)).toBeTruthy()

    // The refresh is still pending: the old list stays and no loading message appears.
    expect(screen.getByText('hola')).toBeTruthy()
    expect(screen.queryByText('Loading vocabulary...')).toBeNull()

    await act(async () => {
      refreshed.resolve(jsonResponse([makeWord(), adios]))
    })
    expect(screen.getByText('adiós')).toBeTruthy()
  })
})

describe('App pronunciation', () => {
  const hola = makeWord()
  const ano = makeWord({ id: 2, spanish: 'el año', english: 'the year', example: '¡Feliz año nuevo!' })
  const historyItem = { id: 7, text: 'hola', voiceId: 'Lupe', size: 10, createdAt: '2026-12-06T12:00:00' }

  function listenButtons() {
    return screen.getAllByRole('button', { name: /^Listen to/ })
  }

  function callsTo(fetchMock: ReturnType<typeof stubApi>, key: string) {
    return fetchMock.mock.calls.filter(
      ([url, init]) => `${init?.method ?? 'GET'} ${url.replace(API_BASE_URL, '')}` === key,
    )
  }

  it('generates one pronunciation, disables every Listen button meanwhile, then plays it', async () => {
    const audio = deferred<Response>()
    let generated = false
    const fetchMock = stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([hola, ano]),
      'POST /api/generate': () => audio.promise,
      '/api/history': async () => jsonResponse(generated ? [historyItem] : []),
      '/api/stats': async () =>
        jsonResponse({ totalGenerations: generated ? 1 : 0, mostUsedVoice: generated ? 'Lupe' : null }),
    })
    render(<App />)
    expect(await screen.findByText('No pronunciations yet.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Listen to "hola"' }))

    const panel = screen.getByRole('region', { name: 'Pronunciation' })
    expect(within(panel).getByRole('status').textContent).toBe('Creating pronunciation for hola...')
    expect(listenButtons().every((button) => button.matches(':disabled'))).toBe(true)
    expect(screen.getByRole('button', { name: 'Listen to "hola"' }).textContent).toBe('Creating...')
    // Another click (even on a different word) starts no second paid request.
    fireEvent.click(screen.getByRole('button', { name: 'Listen to "el año"' }))
    expect(callsTo(fetchMock, 'POST /api/generate')).toHaveLength(1)
    expect(JSON.parse(String(callsTo(fetchMock, 'POST /api/generate')[0][1]?.body))).toEqual({
      vocabularyId: 1,
      voiceId: 'Lupe',
    })

    generated = true
    await act(async () => {
      audio.resolve(jsonResponse(generatedAudioBody()))
    })

    expect(screen.getByRole('group', { name: 'Pronunciation of "hola"' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy()
    expect(listenButtons().some((button) => button.matches(':disabled'))).toBe(false)
    expect(await screen.findByText('Lupe · 10 B ·', { exact: false })).toBeTruthy()
    expect(screen.getByText('Total pronunciations').nextElementSibling?.textContent).toBe('1')
    expect(callsTo(fetchMock, 'GET /api/history')).toHaveLength(2)
    expect(callsTo(fetchMock, 'GET /api/stats')).toHaveLength(2)
  })

  it('shows a fixed message when generation fails and never retries', async () => {
    const fetchMock = stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([hola]),
      'POST /api/generate': async () => jsonResponse({ error: 'AccessDenied arn:aws:secret' }, 503),
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Listen to "hola"' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Pronunciation is temporarily unavailable.')
    expect(document.body.textContent).not.toContain('arn:aws')
    // The vocabulary list still works.
    expect(within(screen.getByRole('region', { name: 'Vocabulary' })).getByText('hola')).toBeTruthy()
    expect(callsTo(fetchMock, 'POST /api/generate')).toHaveLength(1)
    expect(callsTo(fetchMock, 'GET /api/history')).toHaveLength(1) // no refresh after failure
    expect(screen.getByRole('button', { name: 'Listen to "hola"' }).matches(':disabled')).toBe(false)
  })

  it('refuses malformed audio from the server', async () => {
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([hola]),
      'POST /api/generate': async () => jsonResponse(generatedAudioBody({ size: 999 })),
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Listen to "hola"' }))

    expect((await screen.findByRole('alert')).textContent).toContain('could not be used')
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('keeps the pending result when the filter changes, without a new request', async () => {
    const audio = deferred<Response>()
    const fetchMock = stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([hola]),
      '/api/vocabulary?lesson_id=2': async () => jsonResponse([]),
      'POST /api/generate': () => audio.promise,
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Listen to "hola"' }))

    fireEvent.change(screen.getByLabelText('Lesson'), { target: { value: '2' } })
    expect(await screen.findByText('No vocabulary found for this selection.')).toBeTruthy()

    await act(async () => {
      audio.resolve(jsonResponse(generatedAudioBody()))
    })
    expect(screen.getByRole('group', { name: 'Pronunciation of "hola"' })).toBeTruthy()
    expect(callsTo(fetchMock, 'POST /api/generate')).toHaveLength(1)
  })

  it('cancels a pending request when the page goes away and ignores its late answer', async () => {
    const audio = deferred<Response>()
    const fetchMock = stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([hola]),
      'POST /api/generate': () => audio.promise,
    })
    const consoleError = vi.spyOn(console, 'error')
    const { unmount } = render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Listen to "hola"' }))
    const signal = callsTo(fetchMock, 'POST /api/generate')[0][1]?.signal

    unmount()
    expect(signal?.aborted).toBe(true)

    await act(async () => {
      audio.resolve(jsonResponse(generatedAudioBody()))
    })
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('keeps vocabulary working when history and statistics fail', async () => {
    stubApi({
      '/api/lessons': async () => jsonResponse(lessons),
      '/api/vocabulary': async () => jsonResponse([hola]),
      '/api/history': async () => jsonResponse({ error: 'relation does not exist' }, 500),
      '/api/stats': async () => jsonResponse({ error: 'relation does not exist' }, 500),
    })
    render(<App />)

    expect(await screen.findByText('hola')).toBeTruthy()
    const history = screen.getByRole('region', { name: 'Pronunciation history' })
    expect(await within(history).findAllByRole('alert')).toHaveLength(2)
    expect(history.textContent).not.toContain('relation does not exist')
    expect(screen.getByRole('button', { name: 'Add word' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Listen to "hola"' }).matches(':disabled')).toBe(false)
  })
})
