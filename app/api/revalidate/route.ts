/**
 * On-demand revalidation endpoint.
 *
 * Called by lib/revalidate.ts after admin saves so the corresponding
 * static page paths are immediately re-rendered. Never called by end
 * users — gated behind a shared secret.
 *
 * Accepted body shape (any combination):
 *   {
 *     secret: string,                        // required, matched to env
 *     path?:  string,                        // single path
 *     paths?: string[],                      // batch
 *     tag?:   string,                        // cache tag
 *     layout?: { path: string }              // revalidatePath(p, 'layout')
 *   }
 *
 * Response:
 *   200 { revalidated: true, paths: string[], tags: string[], ms, timestamp }
 *   400 { ok: false, error: 'bad_json' | 'no_targets' }
 *   401 { ok: false, error: 'unauthorized' }
 *   429 { ok: false, error: 'rate_limited' }
 *   500 { ok: false, error: 'revalidation_failed' }
 *   503 { ok: false, error: 'not_configured' }
 *
 * Rate limit: 100 hits / minute / IP via the shared in-memory limiter
 * (lib/rate-limit.ts). 100 is generous because a multi-collection admin
 * action can fan out into 5–10 revalidations.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'

import { logger } from '@/lib/logger'
import { getClientIp, rateLimit } from '@/lib/rate-limit'

const REVAL_WINDOW_MS = 60 * 1000
const REVAL_MAX_HITS = 100

type Body = {
  secret?: unknown
  path?: unknown
  paths?: unknown
  tag?: unknown
  layout?: unknown
}

export async function POST(req: NextRequest) {
  // Rate-limit before doing anything else — cheap reject.
  const ip = getClientIp(req)
  const limit = rateLimit({
    bucket: 'revalidate',
    identifier: ip,
    maxHits: REVAL_MAX_HITS,
    windowMs: REVAL_WINDOW_MS,
  })
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'rate_limited', retryAfterSec: limit.retryAfterSec },
      { status: 429 },
    )
  }

  const secret = process.env.REVALIDATION_SECRET
  if (!secret) {
    // No fallback. If the secret is missing in prod the endpoint is closed.
    logger.error(
      'REVALIDATION_SECRET is not set. /api/revalidate is closed; admin saves will not propagate to frontend until this is configured.',
    )
    return NextResponse.json(
      { ok: false, error: 'not_configured' },
      { status: 503 },
    )
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json(
      { ok: false, error: 'bad_json' },
      { status: 400 },
    )
  }

  if (
    !body ||
    typeof body !== 'object' ||
    typeof body.secret !== 'string' ||
    body.secret !== secret
  ) {
    logger.warn({ ip }, 'revalidate: bad or missing secret')
    return NextResponse.json(
      { ok: false, error: 'unauthorized' },
      { status: 401 },
    )
  }

  const start = Date.now()
  const revalidatedPaths: string[] = []
  const revalidatedTags: string[] = []

  try {
    if (
      body.layout &&
      typeof body.layout === 'object' &&
      typeof (body.layout as { path?: unknown }).path === 'string'
    ) {
      const lp = (body.layout as { path: string }).path
      revalidatePath(lp, 'layout')
      revalidatedPaths.push(`${lp} (layout)`)
    }

    if (typeof body.path === 'string') {
      revalidatePath(body.path)
      revalidatedPaths.push(body.path)
    }

    if (Array.isArray(body.paths)) {
      for (const p of body.paths) {
        if (typeof p === 'string' && p.length > 0) {
          revalidatePath(p)
          revalidatedPaths.push(p)
        }
      }
    }

    if (typeof body.tag === 'string' && body.tag.length > 0) {
      revalidateTag(body.tag)
      revalidatedTags.push(body.tag)
    }

    if (revalidatedPaths.length === 0 && revalidatedTags.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'no_targets' },
        { status: 400 },
      )
    }

    const ms = Date.now() - start
    logger.info(
      { paths: revalidatedPaths, tags: revalidatedTags, ms },
      'revalidation completed',
    )
    return NextResponse.json({
      revalidated: true,
      paths: revalidatedPaths,
      tags: revalidatedTags,
      ms,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    logger.error({ err }, 'revalidation handler threw')
    return NextResponse.json(
      { ok: false, error: 'revalidation_failed' },
      { status: 500 },
    )
  }
}
