import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../api/client'
import { deferred, jsonResponse, makeLesson, makeWord } from '../test/helpers'
import { VocabularyForm } from './VocabularyForm'

const lessons = [makeLesson(), makeLesson({ id: 2, title: 'Numbers', position: 2 })]
const saved = makeWord({
  id: 97,
  lesson_id: 2,
  lesson_title: 'Numbers',
  spanish: 'el año',
  english: 'the year',
  gender: 'masculine',
  example: '¿Cuántos años tienes?',
})

// Replaces the default (always failing) fetch with a fake for one test.
function stubFetch(fake: () => Promise<Response>) {
  const fetchMock = vi.fn((_url: string, _init?: RequestInit) => fake())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderForm(defaultLessonId: number | null = null) {
  const onCreated = vi.fn()
  render(<VocabularyForm lessons={lessons} defaultLessonId={defaultLessonId} onCreated={onCreated} />)
  return onCreated
}

function input(label: string) {
  return screen.getByLabelText(label) as HTMLInputElement
}

function fillValidForm() {
  fireEvent.change(screen.getByLabelText('Add to lesson'), { target: { value: '2' } })
  fireEvent.change(input('Spanish word'), { target: { value: ' el año ' } })
  fireEvent.change(input('English translation'), { target: { value: 'the year' } })
  fireEvent.change(screen.getByLabelText('Gender (optional)'), { target: { value: 'masculine' } })
  fireEvent.change(input('Example sentence (optional)'), { target: { value: '¿Cuántos años tienes?' } })
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Add word' }))

describe('VocabularyForm', () => {
  it('posts the exact JSON body, reports the saved word and clears the word fields', async () => {
    const fetchMock = stubFetch(async () => jsonResponse(saved, 201))
    const onCreated = renderForm()

    fillValidForm()
    submit()

    await vi.waitFor(() => expect(onCreated).toHaveBeenCalledWith(saved))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`${API_BASE_URL}/api/vocabulary`)
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      lesson_id: 2,
      spanish: 'el año',
      english: 'the year',
      gender: 'masculine',
      example: '¿Cuántos años tienes?',
    })

    expect(input('Spanish word').value).toBe('')
    expect(input('English translation').value).toBe('')
    expect((screen.getByLabelText('Add to lesson') as HTMLSelectElement).value).toBe('2')
  })

  it('starts with the lesson that is currently selected in the filter', () => {
    renderForm(2)
    expect((screen.getByLabelText('Add to lesson') as HTMLSelectElement).value).toBe('2')
  })

  it('shows field messages and sends nothing when fields are invalid', () => {
    const fetchMock = stubFetch(async () => jsonResponse(saved, 201))
    renderForm()

    fireEvent.change(input('English translation'), { target: { value: 'a'.repeat(121) } })
    submit()

    expect(screen.getByRole('alert').textContent).toBe('Please correct the fields marked below.')
    expect(screen.getByText('Choose a lesson.')).toBeTruthy()
    expect(screen.getByText('Enter the Spanish word.')).toBeTruthy()
    expect(screen.getByText('The English translation must be 120 characters or fewer.')).toBeTruthy()
    expect(input('Spanish word').getAttribute('aria-invalid')).toBe('true')
    expect(input('Spanish word').getAttribute('aria-describedby')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('keeps the entries and shows a safe message when the server fails', async () => {
    stubFetch(async () => jsonResponse({ error: 'password=FAKE-SECRET-VALUE' }, 503))
    const onCreated = renderForm()

    fillValidForm()
    submit()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('temporarily unavailable')
    expect(alert.textContent).toContain('Your entries are still in the form.')
    expect(document.body.textContent).not.toContain('FAKE-SECRET-VALUE')
    expect(input('Spanish word').value).toBe(' el año ')
    expect(input('Example sentence (optional)').value).toBe('¿Cuántos años tienes?')
    expect(onCreated).not.toHaveBeenCalled()
  })

  it('marks the fields Flask rejected with our own messages', async () => {
    stubFetch(async () =>
      jsonResponse(
        { error: 'Validation failed.', details: { lesson_id: 'Lesson 2 does not exist.' } },
        400,
      ),
    )
    renderForm()

    fillValidForm()
    submit()

    expect(
      await screen.findByText(
        'The server could not use this lesson. Reload the page and choose a lesson again.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Lesson 2 does not exist.')).toBeNull()
    expect(screen.getByLabelText('Add to lesson').getAttribute('aria-invalid')).toBe('true')
  })

  it('warns after a network failure that the word may already be saved', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })
    renderForm()

    fillValidForm()
    submit()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('CORS')
    expect(alert.textContent).toContain('may already have been saved')
  })

  it('sends only one request while a submission is pending', async () => {
    const pending = deferred<Response>()
    const fetchMock = stubFetch(() => pending.promise)
    const onCreated = renderForm()

    fillValidForm()
    const form = screen.getByRole('button', { name: 'Add word' }).closest('form')
    if (!form) throw new Error('form not found')
    fireEvent.submit(form)
    fireEvent.submit(form) // a second submit (double click or Enter) while waiting

    expect(fetchMock).toHaveBeenCalledTimes(1)
    // ':disabled' is true for the button itself and for every field inside the
    // disabled fieldset, which is what the browser uses to block input.
    expect(screen.getByRole('button', { name: 'Saving...' }).matches(':disabled')).toBe(true)
    expect(input('Spanish word').matches(':disabled')).toBe(true)
    expect(screen.getByLabelText('Add to lesson').matches(':disabled')).toBe(true)

    await act(async () => {
      pending.resolve(jsonResponse(saved, 201))
    })

    expect(onCreated).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Add word' }).matches(':disabled')).toBe(false)
  })

  describe('after the 30-second request timeout', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('unlocks the form, keeps the entries and warns that the word may be saved', async () => {
      // Like the real fetch(): never answers, but rejects when its signal is aborted.
      const fetchMock = vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true })
          }),
      )
      vi.stubGlobal('fetch', fetchMock)
      const onCreated = renderForm()

      fillValidForm()
      submit()
      expect(screen.getByRole('button', { name: 'Saving...' }).matches(':disabled')).toBe(true)

      await act(async () => {
        await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS)
      })

      const alert = screen.getByRole('alert')
      expect(alert.textContent).toContain('did not respond within 30 seconds')
      expect(alert.textContent).toContain('Your entries are still in the form.')
      expect(alert.textContent).toContain('may already have been saved')
      expect(screen.getByRole('button', { name: 'Add word' }).matches(':disabled')).toBe(false)
      expect(input('Spanish word').value).toBe(' el año ')
      expect(input('English translation').value).toBe('the year')
      expect(onCreated).not.toHaveBeenCalled()
      expect(fetchMock).toHaveBeenCalledTimes(1) // no automatic retry
    })
  })
})
