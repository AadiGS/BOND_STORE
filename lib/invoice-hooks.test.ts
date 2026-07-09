import type { CollectionBeforeChangeHook } from 'payload'
import { describe, expect, it } from 'vitest'

import { computeTotals } from '../collections/Invoices'
import { snapshotBondLineItems } from './invoice-hooks'

/**
 * Regression guard for the invoice PDF-generation bug.
 *
 * The Generate-PDF route (and the secure-files migration) attach the PDF via a
 * PARTIAL update — `{ pdfFile, status, generatedAt }` with NO lineItems. Both
 * beforeChange hooks used to run unconditionally on that payload, returning
 * `lineItems: []` and zeroed totals, which then failed the `lineItems`
 * (required, minRows 1) validation and aborted EVERY PDF generation with a 500.
 *
 * The fix: both hooks must no-op when `lineItems` is absent from the payload.
 * These tests lock that behaviour so the bug can't silently return on a refactor.
 */

type HookArgs = Parameters<CollectionBeforeChangeHook>[0]

const callHook = async (
  hook: CollectionBeforeChangeHook,
  data: Record<string, unknown>,
): Promise<Record<string, unknown>> => {
  const out = await hook({ data, operation: 'update' } as unknown as HookArgs)
  return out as Record<string, unknown>
}

describe('invoice beforeChange hooks — partial-update guard', () => {
  const partialUpdate = {
    pdfFile: 'secure-media-id-123',
    status: 'generated',
    generatedAt: '2026-07-09T00:00:00.000Z',
  }

  it('computeTotals leaves a partial update (no lineItems) untouched', async () => {
    const out = await callHook(computeTotals, { ...partialUpdate })
    expect(out).toEqual(partialUpdate)
    expect('lineItems' in out).toBe(false) // must NOT inject lineItems: []
    expect('grandTotal' in out).toBe(false) // must NOT zero the stored totals
  })

  it('snapshotBondLineItems leaves a partial update (no lineItems) untouched', async () => {
    const out = await callHook(snapshotBondLineItems, { ...partialUpdate })
    expect(out).toEqual(partialUpdate)
    expect('lineItems' in out).toBe(false)
  })

  it('computeTotals STILL computes totals on a full save (guard did not break the happy path)', async () => {
    const out = await callHook(computeTotals, {
      lineItems: [
        { itemName: 'A', quantity: 25, unitPrice: 1000, commission: 3125 },
        { itemName: 'B', quantity: 2, unitPrice: 500, commission: 100 },
      ],
      taxes: { gstApplicable: false },
    })
    expect(out.subtotal).toBe(26000) // 25*1000 + 2*500
    expect(out.totalCommission).toBe(3225) // 3125 + 100
    expect(out.grandTotal).toBe(26000) // no GST
    expect(out.lineItems).toHaveLength(2)
    expect((out.lineItems as Array<{ lineTotal: number }>)[0]!.lineTotal).toBe(
      25000,
    )
  })

  it('computeTotals applies GST correctly on a full save', async () => {
    const out = await callHook(computeTotals, {
      lineItems: [
        { itemName: 'FD', quantity: 1, unitPrice: 1_000_000, commission: 5000 },
      ],
      taxes: { gstApplicable: true, gstPercent: 18 },
    })
    expect(out.subtotal).toBe(1_000_000)
    expect((out.taxes as { gstAmount: number }).gstAmount).toBe(180_000)
    expect(out.grandTotal).toBe(1_180_000)
  })
})
