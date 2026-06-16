/**
 * Text helpers used by collection beforeValidate SEO auto-generation.
 * Pure functions, no I/O.
 */

/**
 * Truncate `str` to fit within `max` total characters, cutting at a word
 * boundary where possible and appending a single Unicode ellipsis (…).
 *
 * - If the input already fits, it's returned unchanged.
 * - The ellipsis is included in the `max` budget, leaving max-1 chars for content.
 * - When the cut at max-1 falls inside a word, we walk back to the last
 *   whitespace within the budget.
 * - When the input is a single long word with no whitespace, we hard-cut at
 *   max-1 and append the ellipsis (graceful fallback).
 *
 * @example
 *   truncateAtWord('Hello world foo bar baz', 12) // → 'Hello world…'
 *   truncateAtWord('Hello world foo bar baz', 10) // → 'Hello…'
 *   truncateAtWord('Hi', 5)                       // → 'Hi'
 *   truncateAtWord('Hellofoobarbaz', 8)           // → 'Hellofo…' (no spaces)
 */
export const truncateAtWord = (str: string, max: number): string => {
  if (max <= 0) return ''
  if (str.length <= max) return str
  if (max === 1) return '…'

  const budget = max - 1
  // Safe cut: the char at `budget` is whitespace (or budget hits end of string),
  // so the slice ends on a word boundary already.
  if (budget >= str.length || /\s/.test(str.charAt(budget))) {
    return `${str.slice(0, budget).trimEnd()}…`
  }

  const candidate = str.slice(0, budget)
  const lastSpace = candidate.lastIndexOf(' ')

  if (lastSpace > 0) {
    return `${candidate.slice(0, lastSpace).trimEnd()}…`
  }

  // Single long word; hard cut.
  return `${candidate.trimEnd()}…`
}

/**
 * Walk a Lexical editor state JSON and return its concatenated plain text.
 * Tolerant of unknown shapes — returns `""` rather than throwing.
 *
 * @example
 *   extractPlainText({ root: { children: [{ children: [{ text: 'Hello' }] }] } })
 *   // → 'Hello'
 */
export const extractPlainText = (lexical: unknown): string => {
  if (!lexical || typeof lexical !== 'object') return ''
  const root = (lexical as { root?: { children?: unknown[] } }).root
  if (!root?.children) return ''
  const parts: string[] = []
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    const n = node as { text?: string; children?: unknown[] }
    if (typeof n.text === 'string') parts.push(n.text)
    if (Array.isArray(n.children)) n.children.forEach(walk)
  }
  root.children.forEach(walk)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/**
 * Word count over plain text. Splits on runs of whitespace.
 * Empty/whitespace-only input returns 0.
 */
export const countWords = (text: string): number => {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}
