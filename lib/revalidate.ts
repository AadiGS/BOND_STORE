/**
 * Fire-and-forget revalidation helpers used by Payload afterChange /
 * afterDelete hooks.
 *
 * Two environments:
 *   - Dev (NODE_ENV !== 'production'): import next/cache directly and call
 *     revalidatePath / revalidateTag in-process. Skips the HTTP round-trip
 *     and the secret check entirely so local development "just works".
 *   - Production: POST to /api/revalidate with the shared REVALIDATION_SECRET.
 *     This goes through the same Next.js process that serves the public
 *     pages, ensuring the revalidation reaches the right cache.
 *
 * All exports are fire-and-forget:
 *   - They do not block the originating save (no await needed by callers)
 *   - They never throw to the caller
 *   - Failures are logged to pino at warn level
 *
 * Caller pattern in a Payload hook:
 *   triggerRevalidation([`/bonds/${doc.slug}`, '/bonds', '/'])
 *   // hook continues / returns immediately
 */

import { logger } from './logger'

const stripTrailingSlash = (s: string): string => s.replace(/\/$/, '')

const getSiteUrl = (): string =>
  stripTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL ?? '')

const isProd = (): boolean => process.env.NODE_ENV === 'production'

export type RevalidationTargets = {
  paths?: string[]
  tag?: string
  /** When set, calls revalidatePath(path, 'layout') — invalidates the
   *  layout boundary, which cascades to every page that uses it. */
  layout?: { path: string }
}

/** Direct dev path — avoids the HTTP hop and the secret check. */
const callDirect = async (targets: RevalidationTargets): Promise<void> => {
  // next/cache is a server-only module; importing dynamically keeps it out
  // of any accidental client bundle.
  const { revalidatePath, revalidateTag } = await import('next/cache')
  if (targets.layout) {
    revalidatePath(targets.layout.path, 'layout')
  }
  if (Array.isArray(targets.paths)) {
    for (const p of targets.paths) {
      if (p) revalidatePath(p)
    }
  }
  if (targets.tag) {
    revalidateTag(targets.tag)
  }
}

/** Production path — POSTs to /api/revalidate. */
const callHttp = async (targets: RevalidationTargets): Promise<void> => {
  const secret = process.env.REVALIDATION_SECRET
  if (!secret) {
    logger.warn(
      'REVALIDATION_SECRET not set in production; admin save will NOT propagate to the public frontend.',
    )
    return
  }
  const siteUrl = getSiteUrl()
  if (!siteUrl) {
    logger.warn(
      'NEXT_PUBLIC_SITE_URL not set in production; cannot call /api/revalidate.',
    )
    return
  }
  try {
    const res = await fetch(`${siteUrl}/api/revalidate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret, ...targets }),
      // Force fresh — never want a cached revalidation response.
      cache: 'no-store',
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      logger.warn(
        { status: res.status, body: text, targets },
        'revalidate POST returned non-OK',
      )
    }
  } catch (err) {
    logger.warn({ err, targets }, 'revalidate POST threw')
  }
}

const dispatch = (targets: RevalidationTargets): void => {
  const empty =
    (!targets.paths || targets.paths.length === 0) &&
    !targets.tag &&
    !targets.layout
  if (empty) return
  const promise = isProd() ? callHttp(targets) : callDirect(targets)
  // Fire and forget. Never let the caller await this.
  promise.catch((err) => {
    logger.warn({ err, targets }, 'revalidation dispatch failed')
  })
}

/* ───────────── Public helpers ───────────── */

export const triggerRevalidation = (paths: string | string[]): void => {
  const list = Array.isArray(paths)
    ? paths.filter((p) => typeof p === 'string' && p.length > 0)
    : paths
      ? [paths]
      : []
  dispatch({ paths: list })
}

export const triggerRevalidationByTag = (tag: string): void => {
  if (!tag) return
  dispatch({ tag })
}

/**
 * Invalidate a layout boundary. Default '/' cascades to every page that
 * uses the root layout, i.e. everything under app/(frontend)/. Use for
 * globals (Brand / Header / Footer / Compliance / etc.) where a change
 * affects the chrome on every page.
 */
export const triggerLayoutRevalidation = (path: string = '/'): void => {
  dispatch({ layout: { path } })
}
