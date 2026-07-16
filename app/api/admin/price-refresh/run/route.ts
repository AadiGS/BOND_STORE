/**
 * Admin "Run Now" trigger for the price refresh.
 *
 * Runs the same shared runner as the scheduler and the /api/cron endpoint,
 * immediately, pricing for the next trading day. Authorised by an admin session
 * (product_manager / super_admin) — the Run Now button in the Price Refresh
 * global calls this with the admin's cookies — or by CRON_SECRET for scripted
 * use.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'
import { runPriceRefresh } from '@/lib/price-refresh-runner'
import { getClientIp, rateLimit } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const limit = rateLimit({
    bucket: 'admin-price-refresh-run',
    identifier: ip,
    maxHits: 10,
    windowMs: 60 * 1000,
  })
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'rate_limited', retryAfterSec: limit.retryAfterSec },
      { status: 429 },
    )
  }

  const payload = await getPayloadClient()

  // Authorise: admin session (product_manager / super_admin) OR CRON_SECRET.
  let authorized = false
  const authHeader = req.headers.get('authorization')
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (bearer && process.env.CRON_SECRET && bearer === process.env.CRON_SECRET) {
    authorized = true
  } else {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const auth = await (payload as any).auth({ headers: req.headers })
      const role = (auth?.user as { role?: string } | undefined)?.role
      authorized = role === 'super_admin' || role === 'product_manager'
    } catch (err) {
      logger.warn({ err }, 'run-now: auth check failed.')
    }
  }
  if (!authorized) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  try {
    const summary = await runPriceRefresh(payload, 'run-now')
    return NextResponse.json(summary)
  } catch (err) {
    logger.error({ err }, 'run-now: price refresh failed.')
    return NextResponse.json({ ok: false, error: 'run_failed' }, { status: 500 })
  }
}
