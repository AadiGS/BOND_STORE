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

  // Parse ?days=N. `Number.isFinite` is the right gate — `Number('')` is 0,
  // `Number('foo')` is NaN, `Number('-3')` is -3. Only finite values are
  // accepted; everything else falls back to the default. The `Math.max(1, …)`
  // clamps so an explicit `?days=0` deletes everything older than 1 day
  // rather than silently reverting to 90.
  const daysParam = req.nextUrl.searchParams.get('days')
  const parsed = daysParam !== null ? Number(daysParam) : NaN
  const days = Number.isFinite(parsed)
    ? Math.max(1, Math.floor(parsed))
    : DEFAULT_RETENTION_DAYS
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)

  try {
    // Payload's bulk `delete` returns `{ docs, errors }`. `docs` are the
    // successfully deleted rows; `errors` lists per-row failures (e.g. a
    // row-level access hook threw). We treat per-row errors as partial
    // success and report both counts so the caller can react.
    const result = (await (payload.delete as (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      a: any,
    ) => Promise<{ docs?: unknown[]; errors?: unknown[] }>)({
      collection: 'audit-logs',
      where: { timestamp: { less_than: cutoff.toISOString() } },
      overrideAccess: true, // we already checked role above
    })) ?? {}
    const deletedCount = Array.isArray(result.docs) ? result.docs.length : 0
    const errors = Array.isArray(result.errors) ? result.errors : []
    const errorCount = errors.length

    if (errorCount > 0) {
      logger.warn(
        {
          days,
          deletedCount,
          errorCount,
          triggeredBy: (user as { email?: string }).email,
          errors,
        },
        'Audit log cleanup completed with per-row errors.',
      )
      // 207 Multi-Status: partial success.
      return NextResponse.json(
        {
          ok: false,
          partial: true,
          deletedCount,
          errorCount,
          retentionDays: days,
          cutoff: cutoff.toISOString(),
          error: `Cleanup completed with ${errorCount} per-row failure${errorCount === 1 ? '' : 's'}. See server logs for details.`,
        },
        { status: 207 },
      )
    }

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
