import type { Payload, PayloadRequest } from 'payload'

import { logger } from './logger'

export type SegmentationThresholds = {
  vipMin: number
  highValueMin: number
  midValueMin: number
  inactiveAfterDays: number
}

export type CustomerSegment =
  | 'vip'
  | 'high_value'
  | 'mid_value'
  | 'starter'
  | 'inactive'

/**
 * Pure: given a customer's lifetime invested + last purchase date + thresholds,
 * returns the segment. No DB access. Idempotent.
 */
export const computeSegment = (
  lifetimeInvested: number,
  lastPurchaseAt: Date | null,
  thresholds: SegmentationThresholds,
): CustomerSegment => {
  if (lastPurchaseAt) {
    const daysSince =
      (Date.now() - lastPurchaseAt.getTime()) / 86_400_000
    if (daysSince > thresholds.inactiveAfterDays) return 'inactive'
  }
  if (lifetimeInvested >= thresholds.vipMin) return 'vip'
  if (lifetimeInvested >= thresholds.highValueMin) return 'high_value'
  if (lifetimeInvested >= thresholds.midValueMin) return 'mid_value'
  return 'starter'
}

type InvoiceLite = {
  id: string | number
  invoiceDate?: string | Date | null
  grandTotal?: number | null
  totalCommission?: number | null
  status?: string | null
}

/**
 * Pure: roll a customer's invoice list into the aggregate fields. Only
 * `status === 'generated'` invoices count. Cancelled/draft are excluded so
 * the totals reflect committed revenue.
 */
export const rollupAggregates = (invoices: InvoiceLite[]) => {
  const generated = invoices.filter((i) => i.status === 'generated')
  let invested = 0
  let commission = 0
  let first: number | null = null
  let last: number | null = null
  for (const inv of generated) {
    invested += Number(inv.grandTotal) || 0
    commission += Number(inv.totalCommission) || 0
    if (inv.invoiceDate) {
      const t = new Date(inv.invoiceDate).getTime()
      if (Number.isFinite(t)) {
        if (first === null || t < first) first = t
        if (last === null || t > last) last = t
      }
    }
  }
  return {
    lifetimeInvested: +invested.toFixed(2),
    lifetimeCommission: +commission.toFixed(2),
    invoiceCount: generated.length,
    firstPurchaseAt: first ? new Date(first).toISOString() : null,
    lastPurchaseAt: last ? new Date(last).toISOString() : null,
  }
}

/**
 * Orchestrator: fetches all invoices for a customer, rolls them up,
 * computes segment, writes back to the customer record. Idempotent.
 *
 * Skips the segment recompute if `segmentManualOverride` is true so VIP
 * pinning and manual reclassification survive.
 */
export const recomputeCustomerAggregates = async (
  customerId: string | number,
  payload: Payload,
  req?: PayloadRequest | { transactionID?: string | number | null } | null,
): Promise<void> => {
  try {
    const txOpts =
      req && (req as { transactionID?: unknown }).transactionID != null
        ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
          { req: req as any }
        : {}

    const [invoicesRes, customer, settings] = await Promise.all([
      payload.find({
        collection: 'invoices',
        where: { customer: { equals: customerId } },
        depth: 0,
        limit: 1000,
        pagination: false,
        ...txOpts,
      }),
      payload.findByID({
        collection: 'customers',
        id: customerId,
        depth: 0,
        ...txOpts,
      }),
      payload.findGlobal({
        slug: 'invoice-settings',
        depth: 0,
      }),
    ])

    const agg = rollupAggregates(
      invoicesRes.docs as unknown as InvoiceLite[],
    )

    const thresholds = ((settings as unknown as Record<string, unknown>)
      .segmentation ?? {}) as SegmentationThresholds

    const c = customer as unknown as Record<string, unknown>
    const nextSegment = c.segmentManualOverride
      ? (c.segment as CustomerSegment)
      : computeSegment(
          agg.lifetimeInvested,
          agg.lastPurchaseAt ? new Date(agg.lastPurchaseAt) : null,
          thresholds,
        )

    await payload.update({
      collection: 'customers',
      id: customerId,
      data: {
        ...agg,
        segment: nextSegment,
      },
      depth: 0,
      ...txOpts,
    })
  } catch (err) {
    logger.error(
      { err, customerId },
      'recomputeCustomerAggregates failed — customer aggregates may be stale',
    )
    // Do not rethrow: a failed aggregate recompute must not block the
    // invoice save. Surfaced via logs + audit; a manual "Recalculate"
    // admin action can repair drift.
  }
}
