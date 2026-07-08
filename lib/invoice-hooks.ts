import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
} from 'payload'

import { recomputeCustomerAggregates } from './customer-aggregates'
import { logger } from './logger'

/**
 * For each existing-bond line item, copy the bond's current published
 * fields into `bondSnapshot` IF the snapshot is empty. Frozen at first
 * save so future bond edits never mutate past invoices, while allowing
 * per-invoice manual overrides afterwards.
 */
export const snapshotBondLineItems: CollectionBeforeChangeHook = async ({
  data,
  req,
}) => {
  // Skip on partial updates that don't touch line items (e.g. the Generate-PDF
  // route attaching pdfFile/status). Without this guard the hook would return
  // `lineItems: []` and wipe the stored items. See computeTotals in Invoices.ts.
  if (!Array.isArray(data?.lineItems)) return data
  const items = data.lineItems
  const next = await Promise.all(
    items.map(async (it: Record<string, unknown>) => {
      if (it.itemType !== 'existing_bond' || !it.linkedBond) return it
      const snap = (it.bondSnapshot ?? {}) as Record<string, unknown>
      const isEmpty =
        !snap.isin && !snap.displayName && !snap.listedSellPrice
      if (!isEmpty) return it

      try {
        const bondId =
          typeof it.linkedBond === 'object' && it.linkedBond !== null
            ? (it.linkedBond as { id: string | number }).id
            : it.linkedBond
        const bond = (await req.payload.findByID({
          collection: 'bonds',
          id: bondId as string | number,
          depth: 0,
        })) as unknown as Record<string, unknown>
        return {
          ...it,
          bondSnapshot: {
            isin: bond.isin ?? null,
            displayName: bond.displayName ?? null,
            couponRate: bond.couponRate ?? null,
            faceValue: bond.faceValue ?? null,
            maturityDate: bond.maturityDate ?? null,
            listedSellPrice: bond.pricePerBond ?? null,
          },
          unitPrice:
            it.unitPrice == null || it.unitPrice === 0
              ? bond.pricePerBond
              : it.unitPrice,
          itemName: it.itemName || bond.displayName,
        }
      } catch (err) {
        logger.warn(
          { err, linkedBond: it.linkedBond },
          'snapshotBondLineItems: failed to fetch linked bond — leaving line as-is',
        )
        return it
      }
    }),
  )
  return { ...data, lineItems: next }
}

/**
 * Auto-generate `invoiceNumber` if not provided. Format: `<PREFIX>-YYYY-NNNN`.
 * Increments InvoiceSettings.nextInvoiceSequence; the unique index on
 * invoiceNumber rejects concurrent collisions.
 */
export const autoNumberInvoice: CollectionBeforeChangeHook = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== 'create') return data
  if (data?.invoiceNumber && String(data.invoiceNumber).trim() !== '')
    return data
  try {
    const settings = (await req.payload.findGlobal({
      slug: 'invoice-settings',
      depth: 0,
    })) as { invoiceNumberPrefix?: string; nextInvoiceSequence?: number }
    const prefix = settings.invoiceNumberPrefix || 'INV'
    const seq = Number(settings.nextInvoiceSequence) || 1
    const year = new Date(data?.invoiceDate ?? Date.now()).getFullYear()
    const padded = String(seq).padStart(4, '0')
    const number = `${prefix}-${year}-${padded}`
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (req.payload as any).updateGlobal({
      slug: 'invoice-settings',
      data: { nextInvoiceSequence: seq + 1 },
    })
    return { ...data, invoiceNumber: number }
  } catch (err) {
    logger.error(
      { err },
      'autoNumberInvoice: failed — admin must enter invoiceNumber manually',
    )
    return data
  }
}

const extractCustomerId = (
  doc: unknown,
): string | number | null => {
  if (!doc || typeof doc !== 'object') return null
  const v = (doc as Record<string, unknown>).customer
  if (v == null) return null
  if (typeof v === 'string' || typeof v === 'number') return v
  if (typeof v === 'object') {
    const id = (v as { id?: string | number }).id
    return id ?? null
  }
  return null
}

export const recomputeAggregatesAfterChange: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
}) => {
  const ids = new Set<string | number>()
  const cur = extractCustomerId(doc)
  const prev = extractCustomerId(previousDoc)
  if (cur != null) ids.add(cur)
  if (prev != null && prev !== cur) ids.add(prev)
  await Promise.all(
    Array.from(ids).map((id) =>
      recomputeCustomerAggregates(id, req.payload, req),
    ),
  )
  return doc
}

export const recomputeAggregatesAfterDelete: CollectionAfterDeleteHook = async ({
  doc,
  req,
}) => {
  const id = extractCustomerId(doc)
  if (id != null) await recomputeCustomerAggregates(id, req.payload, req)
  return doc
}
