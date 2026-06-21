/**
 * Lightweight per-process in-memory rate limiter.
 *
 * Keys are arbitrary strings (typically "<bucket>:<ip>"). Each key keeps a
 * rolling window of hit timestamps; check + record returns whether the call
 * is allowed and, if not, the seconds until the oldest hit ages out.
 *
 * PRODUCTION NOTE: in-memory means each Node process has its own counters.
 * For a multi-instance deploy (Vercel / autoscaled containers / load-balanced
 * EC2), swap this for Redis-backed counters (e.g. @upstash/ratelimit or a
 * thin wrapper over ioredis INCR+EXPIRE). The function signatures below
 * stay the same — only the storage backend changes.
 */

type Hits = number[]

const STORE: Map<string, Hits> = new Map()

/** Periodically prune keys whose entire window has aged out. */
const PRUNE_INTERVAL_MS = 5 * 60 * 1000
let pruneTimer: NodeJS.Timeout | null = null
const ensurePruner = (windowsMs: number) => {
  if (pruneTimer) return
  pruneTimer = setInterval(() => {
    const cutoff = Date.now() - windowsMs
    for (const [k, hits] of STORE) {
      const fresh = hits.filter((t) => t >= cutoff)
      if (fresh.length === 0) STORE.delete(k)
      else STORE.set(k, fresh)
    }
  }, PRUNE_INTERVAL_MS)
  // Don't keep the process alive solely for pruning.
  pruneTimer.unref?.()
}

export type RateLimitArgs = {
  /** Globally unique bucket name, e.g. 'leads', 'unsubscribe', 'search'. */
  bucket: string
  /** Caller identifier — usually the client IP. */
  identifier: string
  /** Max hits allowed within the window. */
  maxHits: number
  /** Window size in milliseconds. */
  windowMs: number
}

export type RateLimitResult = {
  ok: boolean
  /** Seconds until the oldest hit in the window ages out (set on rejection). */
  retryAfterSec?: number
  /** Hits made within the window, AFTER this check. */
  count: number
}

export const rateLimit = ({
  bucket,
  identifier,
  maxHits,
  windowMs,
}: RateLimitArgs): RateLimitResult => {
  ensurePruner(windowMs)
  const key = `${bucket}:${identifier}`
  const now = Date.now()
  const cutoff = now - windowMs
  const hits = (STORE.get(key) ?? []).filter((t) => t >= cutoff)
  if (hits.length >= maxHits) {
    const oldest = hits[0]!
    return {
      ok: false,
      count: hits.length,
      retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)),
    }
  }
  hits.push(now)
  STORE.set(key, hits)
  return { ok: true, count: hits.length }
}

/**
 * Extract the client IP from a Next.js request, honoring proxy headers.
 * Falls back to a constant string when nothing is available so the limiter
 * still buckets (less precisely) rather than failing open.
 */
export const getClientIp = (
  req: { headers: Headers } | Request,
): string => {
  const h = req.headers
  const xff = h.get('x-forwarded-for')
  if (xff) {
    // Trust only the LEFTMOST entry — that's the original client per spec;
    // intermediaries append to the right. Don't strip in untrusted setups.
    return xff.split(',')[0]!.trim()
  }
  const real = h.get('x-real-ip')
  if (real) return real.trim()
  const cf = h.get('cf-connecting-ip')
  if (cf) return cf.trim()
  return 'unknown'
}
