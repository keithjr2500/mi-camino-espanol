import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeWord } from '../test/helpers'
import { VocabularyList } from './VocabularyList'

describe('VocabularyList', () => {
  it('renders one card per word, keeping Spanish accents and punctuation', () => {
    const words = [
      makeWord(),
      makeWord({
        id: 2,
        spanish: 'el año',
        english: 'the year',
        gender: 'masculine',
        example: '¡Feliz año nuevo!',
      }),
    ]
    render(<VocabularyList words={words} showLesson={false} />)

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('el año')).toBeTruthy()
    expect(screen.getByText('¡Hola! ¿Qué tal?')).toBeTruthy()
    expect(screen.getByText('¡Feliz año nuevo!')).toBeTruthy()
    expect(screen.getByText('masculine')).toBeTruthy()
  })

  it('leaves out gender and example when they are null', () => {
    render(<VocabularyList words={[makeWord({ gender: null, example: null })]} showLesson={false} />)

    const card = screen.getByRole('listitem')
    expect(within(card).getAllByText(/./)).toHaveLength(2) // only "hola" and "hello"
  })

  it('shows the lesson title only when asked to', () => {
    const { rerender } = render(<VocabularyList words={[makeWord()]} showLesson={false} />)
    expect(screen.queryByText('Greetings and Introductions')).toBeNull()

    rerender(<VocabularyList words={[makeWord()]} showLesson={true} />)
    expect(screen.getByText('Greetings and Introductions')).toBeTruthy()
  })

  it('marks Spanish text with lang="es"', () => {
    render(<VocabularyList words={[makeWord()]} showLesson={false} />)

    expect(screen.getByText('hola').getAttribute('lang')).toBe('es')
    expect(screen.getByText('¡Hola! ¿Qué tal?').getAttribute('lang')).toBe('es')
    expect(screen.getByText('hello').getAttribute('lang')).toBeNull()
  })
})
