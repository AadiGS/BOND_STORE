import { describe, expect, it } from 'vitest'

import { truncateAtWord } from './text-utils'

describe('truncateAtWord', () => {
  it('returns input unchanged when shorter than max', () => {
    expect(truncateAtWord('Hello', 10)).toBe('Hello')
  })

  it('returns input unchanged on exact-fit', () => {
    expect(truncateAtWord('Hello', 5)).toBe('Hello')
  })

  it('cuts at a word boundary when one fits within budget', () => {
    // "Hello world foo bar baz" → "Hello world…" is 12 chars total
    expect(truncateAtWord('Hello world foo bar baz', 12)).toBe('Hello world…')
  })

  it('walks back to last whitespace when budget falls mid-word', () => {
    // budget=9 lands on the "l" in "world"; last space before it is after "Hello"
    expect(truncateAtWord('Hello world foo bar baz', 10)).toBe('Hello…')
  })

  it('hard-cuts a single long word with no whitespace', () => {
    expect(truncateAtWord('Hellofoobarbaz', 8)).toBe('Hellofo…')
  })

  it('handles max <= 1 gracefully', () => {
    expect(truncateAtWord('Hello world', 1)).toBe('…')
    expect(truncateAtWord('Hello world', 0)).toBe('')
  })

  it('never produces output longer than max', () => {
    const long = 'The quick brown fox jumps over the lazy dog repeatedly today'
    for (const cap of [10, 20, 30, 40, 50, 60, 160]) {
      expect(truncateAtWord(long, cap).length).toBeLessThanOrEqual(cap)
    }
  })
})
