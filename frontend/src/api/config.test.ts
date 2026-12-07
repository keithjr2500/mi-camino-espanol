import { describe, expect, it } from 'vitest'
import { API_BASE_URL } from './client'
import { LOCAL_API_BASE_URL, describeApiLocation, resolveApiBaseUrl } from './config'

describe('resolveApiBaseUrl', () => {
  it('uses the local Flask address when the setting is not defined', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('http://127.0.0.1:5000')
  })

  it('keeps an explicitly empty value empty (same origin)', () => {
    expect(resolveApiBaseUrl('')).toBe('')
    expect(resolveApiBaseUrl('  ')).toBe('')
  })

  it('accepts an http(s) origin and drops a trailing slash', () => {
    expect(resolveApiBaseUrl('http://127.0.0.1:5000/')).toBe('http://127.0.0.1:5000')
    expect(resolveApiBaseUrl('https://example.test')).toBe('https://example.test')
  })

  it.each(['127.0.0.1:5000', 'ftp://host', 'http://host/api', 'http://ho st', 'javascript:alert(1)'])(
    'rejects %j',
    (value) => {
      expect(() => resolveApiBaseUrl(value)).toThrow('VITE_API_BASE_URL')
    },
  )
})

describe('API_BASE_URL in the test environment', () => {
  it('is the local address, because the tests leave VITE_API_BASE_URL unset', () => {
    expect(API_BASE_URL).toBe(LOCAL_API_BASE_URL)
  })
})

describe('describeApiLocation', () => {
  it('names the same-origin API readably', () => {
    expect(describeApiLocation('')).toBe('this site (/api)')
    expect(describeApiLocation('http://127.0.0.1:5000')).toBe('http://127.0.0.1:5000')
  })
})
