/**
 * Hook factory: attach to any collection's hooks block to get automatic
 * create / update / delete audit logging.
 *
 *   import { createAuditHooks } from '../lib/audit-hooks'
 *   const audit = createAuditHooks('bonds', (doc) => doc.displayName)
 *   …
 *   hooks: {
 *     afterChange: [audit.afterChange],
 *     afterDelete: [audit.afterDelete],
 *   }
 *
 * The `displayLabel` callback derives a human-readable label from the doc
 * (used for the audit row's `targetDisplay`). It receives the doc shape
 * unchanged from Payload; return whatever string is most useful for log
 * scanning (display name, email, title, etc.).
 */

import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
} from 'payload'

import { diffTopLevelFields, logAudit } from './audit'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDoc = Record<string, any>

export const createAuditHooks = (
  collectionSlug: string,
  displayLabel: (doc: AnyDoc) => string | undefined = (doc) =>
    (doc?.displayName ||
      doc?.name ||
      doc?.title ||
      doc?.email ||
      doc?.slug) as string | undefined,
): {
  afterChange: CollectionAfterChangeHook
  afterDelete: CollectionAfterDeleteHook
} => {
  const afterChange: CollectionAfterChangeHook = ({
    doc,
    previousDoc,
    operation,
    req,
  }) => {
    const eventType = operation === 'create' ? 'create' : 'update'
    const changedFields =
      operation === 'update'
        ? diffTopLevelFields(previousDoc as AnyDoc, doc as AnyDoc)
        : undefined
    // For updates with no detected changes (e.g. autosave with same values),
    // skip to keep the log tidy.
    if (operation === 'update' && (!changedFields || changedFields.length === 0)) {
      return doc
    }
    const label = displayLabel(doc as AnyDoc)
    logAudit(req.payload, {
      eventType,
      user: req.user as { id?: string | number; email?: string; role?: string } | null,
      req,
      targetCollection: collectionSlug,
      targetId: (doc as AnyDoc)?.id,
      targetDisplay: label,
      changedFields,
      description:
        operation === 'create'
          ? `Created ${collectionSlug}${label ? `: ${label}` : ''}`
          : `Updated ${collectionSlug}${label ? `: ${label}` : ''} (${changedFields?.length ?? 0} field${changedFields?.length === 1 ? '' : 's'})`,
    })
    return doc
  }

  const afterDelete: CollectionAfterDeleteHook = ({ doc, id, req }) => {
    const label = displayLabel(doc as AnyDoc)
    logAudit(req.payload, {
      eventType: 'delete',
      user: req.user as { id?: string | number; email?: string; role?: string } | null,
      req,
      targetCollection: collectionSlug,
      targetId: id,
      targetDisplay: label,
      description: `Deleted ${collectionSlug}${label ? `: ${label}` : ''}`,
    })
  }

  return { afterChange, afterDelete }
}
