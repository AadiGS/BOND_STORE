/**
 * Render-time substitution of `{{token}}` placeholders inside Payload
 * page layouts.
 *
 * Use case: the 5 legal pages (privacy-policy, terms, disclaimers,
 * cookie-policy, grievance-redressal) are seeded with placeholders like
 * `{{compliance.grievanceOfficer.name}}` and `{{lastUpdated}}`. We resolve
 * these against the live Compliance global on the server, per request,
 * before handing the layout to BlockRenderer.
 *
 * Rules:
 *   - Tokens that resolve to a string / number / boolean are substituted.
 *   - Tokens that resolve to undefined, null, an empty string, or a
 *     non-primitive value (object / array) are LEFT IN PLACE as the
 *     literal `{{token}}`. This makes missing Compliance fields visible
 *     on the public page so editors notice and fill them in.
 *   - The token regex is non-greedy and accepts only paths (letters,
 *     digits, dots, underscores). Whitespace inside the braces is
 *     trimmed.
 *
 * Why not pre-substitute at seed time? Because Compliance is admin-
 * editable. If we baked values into the Lexical JSON at seed, every
 * Compliance change would require re-running the seed to refresh the
 * legal pages. With render-time substitution, edits in the global flow
 * to every page on the next request.
 */

import { logger } from './logger'

export type TokenContext = {
  compliance: Record<string, unknown> | null
  /** Used by the special `{{lastUpdated}}` token. */
  lastUpdated: Date | null
}

const TOKEN_RE = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const formatDate = (d: Date): string =>
  `${d.getDate().toString().padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`

const getByPath = (
  obj: Record<string, unknown> | null,
  path: string,
): string | undefined => {
  if (!obj) return undefined
  const parts = path.split('.')
  let cur: unknown = obj
  for (const p of parts) {
    if (cur === null || cur === undefined || typeof cur !== 'object') {
      return undefined
    }
    cur = (cur as Record<string, unknown>)[p]
  }
  if (cur === null || cur === undefined) return undefined
  if (typeof cur === 'object') return undefined
  return String(cur)
}

const resolveToken = (
  rawPath: string,
  ctx: TokenContext,
): string | undefined => {
  const path = rawPath.trim()
  if (path === 'lastUpdated') {
    return ctx.lastUpdated ? formatDate(ctx.lastUpdated) : undefined
  }
  if (path.startsWith('compliance.')) {
    return getByPath(ctx.compliance, path.slice('compliance.'.length))
  }
  return undefined
}

/** Replace tokens in a single string. Unresolved tokens stay literal. */
export const substituteString = (text: string, ctx: TokenContext): string =>
  text.replace(TOKEN_RE, (full, rawPath: string) => {
    const value = resolveToken(rawPath, ctx)
    if (value === undefined || value === '') return full
    return value
  })

/**
 * Walk an arbitrary nested structure (typically a Lexical doc or a
 * page-builder layout array) and substitute tokens in every string
 * field. Returns a fresh structure; the input is not mutated.
 */
export const substituteInLayout = <T>(layout: T, ctx: TokenContext): T => {
  if (layout === null || layout === undefined) return layout
  // Cheap deep clone via JSON. Lexical / Payload page-builder layouts are
  // pure JSON, so this is safe and cheap relative to the network/db cost
  // of the request itself.
  let clone: unknown
  try {
    clone = JSON.parse(JSON.stringify(layout))
  } catch (err) {
    logger.warn({ err }, 'Token substitution: layout not JSON-serialisable; skipping.')
    return layout
  }
  walk(clone, ctx)
  return clone as T
}

const walk = (node: unknown, ctx: TokenContext): void => {
  if (Array.isArray(node)) {
    for (const item of node) walk(item, ctx)
    return
  }
  if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>
    // Lexical text nodes carry their literal text in `text`. Substitute first
    // so we don't walk *into* the (now-replaced) string.
    if (typeof obj.text === 'string') {
      obj.text = substituteString(obj.text, ctx)
    }
    for (const key of Object.keys(obj)) {
      if (key === 'text') continue
      walk(obj[key], ctx)
    }
  }
}
