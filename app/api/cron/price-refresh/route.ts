/**
 * External/manual trigger for the daily price refresh.
 *
 * The primary trigger is now the in-app scheduler (lib/price-refresh-scheduler),
 * configured from the Price Refresh global in admin. This endpoint remains as a
 * CRON_SECRET-protected way to run the same shared runner from an external
 * scheduler or a script. All three triggers (scheduler, admin "Run Now", this
 * endpoint) call `runPriceRefresh`.
 *
 * Auth: shared CRON_SECRET via `Authorization: Bearer <secret>` or `{ secret }`.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'
import { runPriceRefresh } from '@/lib/price-refresh-runner'
import { getClientIp, rateLimit } from '@/lib/rate-limit'

const WINDOW_MS = 60 * 1000
const MAX_HITS = 5

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const limit = rateLimit({
    bucket: 'cron-price-refresh',
    identifier: ip,
    maxHits: MAX_HITS,
    windowMs: WINDOW_MS,
  })
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'rate_limited', retryAfterSec: limit.retryAfterSec },
      { status: 429 },
    )
  }

  const secret = process.env.CRON_SECRET
  if (!secret) {
    logger.error('CRON_SECRET is not set. /api/cron/price-refresh is closed.')
    return NextResponse.json(
      { ok: false, error: 'not_configured' },
      { status: 503 },
    )
  }

  const authHeader = req.headers.get('authorization')
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  let bodySecret: string | undefined
  try {
    const body = (await req.json()) as { secret?: unknown }
    if (typeof body?.secret === 'string') bodySecret = body.secret
  } catch {
    // empty / non-JSON body is fine; fall back to the bearer token
  }
  if ((bearer ?? bodySecret) !== secret) {
    logger.warn({ ip }, 'price-refresh: bad or missing secret')
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  try {
    const payload = await getPayloadClient()
    const summary = await runPriceRefresh(payload, 'cron')
    return NextResponse.json(summary)
  } catch (err) {
    logger.error({ err }, 'price-refresh: run failed.')
    return NextResponse.json({ ok: false, error: 'run_failed' }, { status: 500 })
  }
}
