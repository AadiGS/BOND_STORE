/**
 * Audit logger — writes to the `audit-logs` collection via the local Payload
 * API. Fire-and-forget: failures are logged to pino but never block the
 * originating operation. This is deliberate — audit gaps are preferable to
 * blocked admin actions.
 */

import type { Payload, PayloadRequest } from 'payload'

import { logger } from './logger'

export type AuditEventType =
  | 'login_success'
  | 'login_failure'
  | 'logout'
  | 'create'
  | 'update'
  | 'delete'
  | 'access_denied'
  | 'revalidate'
  | 'invoice_generated'
  | 'secure_file_access'

type UserLike = { id?: string | number; email?: string; role?: string } | null | undefined

export type LogAuditArgs = {
  eventType: AuditEventType
  user?: UserLike
  req?: PayloadRequest | { headers: Headers } | null
  targetCollection?: string
  targetId?: string | number
  targetDisplay?: string
  changedFields?: string[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>
  description?: string
}

const extractIp = (
  req: LogAuditArgs['req'],
): string | undefined => {
  if (!req) return undefined
  // PayloadRequest exposes headers as a Headers instance (Next.js fetch).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const h = (req as any).headers as Headers | undefined
  if (!h?.get) return undefined
  const xff = h.get('x-forwarded-for')
  if (xff) return xff.split(',')[0]!.trim()
  return h.get('x-real-ip') ?? h.get('cf-connecting-ip') ?? undefined
}

const extractUserAgent = (
  req: LogAuditArgs['req'],
): string | undefined => {
  if (!req) return undefined
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const h = (req as any).headers as Headers | undefined
  return h?.get?.('user-agent') ?? undefined
}

export const logAudit = (
  payload: Payload,
  args: LogAuditArgs,
): void => {
  // Build outside the promise so we can attach context to error logs if needed.
  const data: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    eventType: args.eventType,
    userId: args.user?.id ?? null,
    userEmail: args.user?.email ?? null,
    userRole: args.user?.role ?? null,
    targetCollection: args.targetCollection ?? null,
    targetId: args.targetId !== undefined ? String(args.targetId) : null,
    targetDisplay: args.targetDisplay ?? null,
    ipAddress: extractIp(args.req) ?? null,
    userAgent: extractUserAgent(args.req) ?? null,
    geolocation: null, // TODO: ipinfo.io integration post-launch
    changedFields: args.changedFields ?? null,
    metadata: args.metadata ?? null,
    description: args.description ?? null,
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ;(payload.create as (a: any) => Promise<unknown>)({
    collection: 'audit-logs',
    data,
    // System write — bypass the access:create=false guard.
    overrideAccess: true,
  }).catch((err: unknown) => {
    logger.warn(
      { err, eventType: args.eventType, targetCollection: args.targetCollection },
      'Audit log write failed; continuing without audit trail.',
    )
  })
}

/**
 * Compare two documents and return the list of top-level field keys whose
 * values differ. Values themselves are NOT returned (privacy: passwords,
 * lead PII, etc. must not land in audit logs). Nested object changes are
 * detected at the top level only.
 */
export const diffTopLevelFields = (
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
): string[] => {
  if (!before || !after) return []
  const changed: string[] = []
  const keys = new Set([...Object.keys(before), ...Object.keys(after)])
  // Skip Payload metadata fields that change on every save.
  const SKIP = new Set(['updatedAt', 'createdAt', 'id', '_id', '__v'])
  for (const k of keys) {
    if (SKIP.has(k)) continue
    const a = before[k]
    const b = after[k]
    if (a === b) continue
    // Shallow JSON compare for objects/arrays.
    try {
      if (JSON.stringify(a) === JSON.stringify(b)) continue
    } catch {
      // Fall through; treat as changed if non-serialisable.
    }
    changed.push(k)
  }
  return changed
}
