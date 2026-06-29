/**
 * Hook factory: attach to any collection's hooks block to get automatic
 * create / update / delete audit logging AND (optionally) on-demand
 * frontend revalidation when a save changes user-visible content.
 *
 *   import { createAuditHooks } from '../lib/audit-hooks'
 *   const audit = createAuditHooks(
 *     'bonds',
 *     (doc) => doc.displayName,
 *     {
 *       afterChange: (doc) => ({ paths: [`/bonds/${doc.slug}`, '/bonds', '/'] }),
 *       afterDelete: () => ({ paths: ['/bonds', '/'] }),
 *     },
 *   )
 *   ...
 *   hooks: {
 *     afterChange: [audit.afterChange],
 *     afterDelete: [audit.afterDelete],
 *   }
 *
 * The `displayLabel` callback derives a human-readable label for
 * `targetDisplay`. The `revalidate` config (optional 3rd arg) tells the
 * factory what to invalidate after a save. For each save:
 *   1. The normal create / update / delete audit entry is written.
 *   2. If revalidate config is provided AND returns non-empty targets,
 *      a separate `eventType: 'revalidate'` audit entry is written with
 *      the targets in metadata (so admins can trace what got invalidated).
 *   3. `triggerRevalidation` is called fire-and-forget — it never blocks
 *      the save and never throws to Payload.
 */

import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

import { diffTopLevelFields, logAudit } from './audit'
import {
  triggerLayoutRevalidation,
  triggerRevalidation,
  triggerRevalidationByTag,
} from './revalidate'

/**
 * Standard `afterChange` for a global. Logs a `revalidate` audit entry
 * (so admins can trace which global save fired which invalidation) and
 * fires a root-layout revalidation. Layout invalidation cascades to every
 * page that uses `app/(frontend)/layout.tsx`, which is everything public.
 *
 *   hooks: { afterChange: [globalRevalidateLayout('brand')] }
 */
export const globalRevalidateLayout = (
  globalSlug: string,
): GlobalAfterChangeHook => {
  return ({ doc, req }) => {
    triggerLayoutRevalidation('/')
    logAudit(req.payload, {
      eventType: 'revalidate',
      user: req.user as { id?: string | number; email?: string; role?: string } | null,
      req,
      targetCollection: `global:${globalSlug}`,
      metadata: { trigger: 'globalAfterChange', kind: 'layout', value: '/' },
      description: `Revalidated layout / after update on global:${globalSlug}`,
    })
    return doc
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDoc = Record<string, any>

export type RevalidateTargets =
  | { paths: string[]; layout?: false; tag?: undefined }
  | { layout: true; paths?: undefined; tag?: undefined }
  | { tag: string; paths?: undefined; layout?: undefined }
  | null
  | undefined

export type RevalidateConfig = {
  afterChange?: (doc: AnyDoc) => RevalidateTargets
  afterDelete?: (doc: AnyDoc) => RevalidateTargets
}

const fire = (
  targets: RevalidateTargets,
): { kind: 'paths' | 'layout' | 'tag'; value: string[] | string } | null => {
  if (!targets) return null
  if ('layout' in targets && targets.layout === true) {
    triggerLayoutRevalidation('/')
    return { kind: 'layout', value: '/' }
  }
  if ('tag' in targets && typeof targets.tag === 'string' && targets.tag) {
    triggerRevalidationByTag(targets.tag)
    return { kind: 'tag', value: targets.tag }
  }
  if ('paths' in targets && Array.isArray(targets.paths) && targets.paths.length > 0) {
    triggerRevalidation(targets.paths)
    return { kind: 'paths', value: targets.paths }
  }
  return null
}

export const createAuditHooks = (
  collectionSlug: string,
  displayLabel: (doc: AnyDoc) => string | undefined = (doc) =>
    (doc?.displayName ||
      doc?.name ||
      doc?.title ||
      doc?.email ||
      doc?.slug) as string | undefined,
  revalidate?: RevalidateConfig,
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

    // Revalidate user-visible paths if configured.
    if (revalidate?.afterChange) {
      const targets = revalidate.afterChange(doc as AnyDoc)
      const fired = fire(targets)
      if (fired) {
        logAudit(req.payload, {
          eventType: 'revalidate',
          user: req.user as { id?: string | number; email?: string; role?: string } | null,
          req,
          targetCollection: collectionSlug,
          targetId: (doc as AnyDoc)?.id,
          targetDisplay: label,
          metadata: { trigger: 'afterChange', kind: fired.kind, value: fired.value },
          description: `Revalidated ${
            fired.kind === 'layout'
              ? `layout ${fired.value}`
              : fired.kind === 'tag'
                ? `tag ${fired.value}`
                : `${(fired.value as string[]).length} path(s)`
          } after ${operation} on ${collectionSlug}`,
        })
      }
    }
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

    if (revalidate?.afterDelete) {
      const targets = revalidate.afterDelete(doc as AnyDoc)
      const fired = fire(targets)
      if (fired) {
        logAudit(req.payload, {
          eventType: 'revalidate',
          user: req.user as { id?: string | number; email?: string; role?: string } | null,
          req,
          targetCollection: collectionSlug,
          targetId: id,
          targetDisplay: label,
          metadata: { trigger: 'afterDelete', kind: fired.kind, value: fired.value },
          description: `Revalidated ${
            fired.kind === 'layout'
              ? `layout ${fired.value}`
              : fired.kind === 'tag'
                ? `tag ${fired.value}`
                : `${(fired.value as string[]).length} path(s)`
          } after delete on ${collectionSlug}`,
        })
      }
    }
  }

  return { afterChange, afterDelete }
}
