// Helpers for pronunciation: safe error messages and time formatting.

import { ApiError } from '../api/errors'

// Fixed messages for a failed pronunciation request. The server's own error
// text is never shown. No message suggests an automatic retry: each request
// can cost money, so trying again is always the user's choice.
export function describePronunciationError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Something went wrong while creating the audio.'
  }
  if (error.kind === 'network') {
    // The request may have reached Flask (and Polly) before the connection failed.
    return `${error.message} The audio may still have been created on the server.`
  }
  if (error.kind === 'invalid-json' || error.kind === 'invalid-response') {
    return 'The server sent audio that could not be used.'
  }
  if (error.kind === 'http') {
    if (error.status === 404) {
      return 'This word was not found on the server. Reload the list and try again.'
    }
    if (error.status === 503) {
      return 'Pronunciation is temporarily unavailable. Please try again later.'
    }
    if (error.status === 502) {
      return 'Amazon Polly could not create audio for this word.'
    }
    if (error.status === 400 || error.status === 413) {
      return 'The server did not accept the pronunciation request.'
    }
    return 'The server had a problem creating the audio. Please try again later.'
  }
  return 'Something went wrong while creating the audio.'
}

// 75.4 seconds -> "1:15". Unknown or invalid times show as "0:00".
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00'
  }
  const whole = Math.floor(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}
