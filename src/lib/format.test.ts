import { describe, expect, it } from 'vitest'
import { formatMinutes, initials, padIndex, plural } from './format'
import { safeNext } from './navigation'

describe('format helpers', () => {
  it('formats minutes into human durations', () => {
    expect(formatMinutes(10)).toBe('10 min')
    expect(formatMinutes(60)).toBe('1 hr')
    expect(formatMinutes(90)).toBe('1 hr 30 min')
  })

  it('pads card indexes', () => {
    expect(padIndex(0)).toBe('01')
    expect(padIndex(35)).toBe('36')
  })

  it('builds initials without crashing on empty names', () => {
    expect(initials('Demo Human')).toBe('DH')
    expect(initials('demo')).toBe('DE')
    expect(initials('')).toBe('?')
  })

  it('pluralises counts', () => {
    expect(plural(1, 'activity', 'activities')).toBe('activity')
    expect(plural(2, 'activity', 'activities')).toBe('activities')
  })
})

describe('safeNext', () => {
  it('only allows local paths', () => {
    expect(safeNext('/explore')).toBe('/explore')
    expect(safeNext('https://evil.example')).toBe('/me')
    expect(safeNext('//evil.example')).toBe('/me')
    expect(safeNext('/\\evil.example')).toBe('/me')
    expect(safeNext(null)).toBe('/me')
  })
})
