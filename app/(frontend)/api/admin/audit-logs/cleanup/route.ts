/**
 * Manual audit-log retention cleanup.
 *
 * Super-admin only. Deletes audit-log entries older than the configured
 * retention window (default 90 days). Idempotent.
 *
 * No cron; super_admin triggers it on demand (or wires it to their own
 * scheduler). Keeping it manual so unintentional auto-purges don't
 * destroy evidence during an active investigation.
 *
 * POST /api/admin/audit-logs/cleanup
 *   Optional ?days=N to override the retention window.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'

const DEFAULT_RETENTION_DAYS = 90

export async function POST(req: NextRequest) {
  const payload = await getPayloadClient()

  // Auth — Payload's local API exposes the authed user via `payload.auth()`
  // when called with the request. We trust Payload's session validation.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auth = await (payload as any).auth({ headers: req.headers })
  const user = auth?.user as { role?: string } | undefined
  if (!user || user.role !== 'super_admin') {
    return NextResponse.json(
      { ok: false, error: 'Super admin only.' },
      { status: 403 },
    )
  }

  const daysParam = req.nextUrl.searchParams.get('days')
  const days = daysParam ? Math.max(1, Number(daysParam) || DEFAULT_RETENTION_DAYS) : DEFAULT_RETENTION_DAYS
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (payload.delete as (a: any) => Promise<{ docs: unknown[] }>)({
      collection: 'audit-logs',
      where: { timestamp: { less_than: cutoff.toISOString() } },
      overrideAccess: true, // we already checked role above
    })
    const deletedCount = Array.isArray(result?.docs) ? result.docs.length : 0
    logger.info(
      { days, deletedCount, triggeredBy: (user as { email?: string }).email },
      'Audit log cleanup completed.',
    )
    return NextResponse.json({
      ok: true,
      deletedCount,
      retentionDays: days,
      cutoff: cutoff.toISOString(),
    })
  } catch (err) {
    logger.error({ err }, 'Audit log cleanup failed.')
    return NextResponse.json(
      { ok: false, error: 'Cleanup failed; check server logs.' },
      { status: 500 },
    )
  }
}
