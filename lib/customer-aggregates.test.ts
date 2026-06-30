import { describe, expect, it, vi } from 'vitest'

import {
  computeSegment,
  recomputeCustomerAggregates,
  rollupAggregates,
  type SegmentationThresholds,
} from './customer-aggregates'

/* ─────────────── computeSegment ─────────────── */

describe('computeSegment', () => {
  const thresholds: SegmentationThresholds = {
    vipMin: 50_000_000,
    highValueMin: 5_000_000,
    midValueMin: 500_000,
    inactiveAfterDays: 365,
  }

  it('returns "starter" when invested below mid threshold and no purchase history', () => {
    expect(computeSegment(0, null, thresholds)).toBe('starter')
    expect(computeSegment(499_999, null, thresholds)).toBe('starter')
  })

  it('returns "mid_value" exactly at midValueMin', () => {
    expect(computeSegment(500_000, new Date(), thresholds)).toBe('mid_value')
  })

  it('returns "high_value" exactly at highValueMin', () => {
    expect(computeSegment(5_000_000, new Date(), thresholds)).toBe('high_value')
  })

  it('returns "vip" exactly at vipMin', () => {
    expect(computeSegment(50_000_000, new Date(), thresholds)).toBe('vip')
  })

  it('returns "vip" above vipMin', () => {
    expect(computeSegment(100_000_000, new Date(), thresholds)).toBe('vip')
  })

  it('flips to "inactive" when last purchase is past the inactive window — even for high invested', () => {
    const twoYearsAgo = new Date(Date.now() - 730 * 86_400_000)
    expect(computeSegment(75_000_000, twoYearsAgo, thresholds)).toBe(
      'inactive',
    )
  })

  it('does NOT flip to "inactive" when last purchase is just inside the window', () => {
    const justInside = new Date(Date.now() - 360 * 86_400_000)
    expect(computeSegment(75_000_000, justInside, thresholds)).toBe('vip')
  })

  it('treats null lastPurchaseAt as "never inactive"', () => {
    expect(computeSegment(0, null, thresholds)).toBe('starter')
    expect(computeSegment(60_000_000, null, thresholds)).toBe('vip')
  })
})

/* ─────────────── rollupAggregates ─────────────── */

describe('rollupAggregates', () => {
  it('returns zeroes for empty input', () => {
    expect(rollupAggregates([])).toEqual({
      lifetimeInvested: 0,
      lifetimeCommission: 0,
      invoiceCount: 0,
      firstPurchaseAt: null,
      lastPurchaseAt: null,
    })
  })

  it('excludes draft and cancelled invoices from sums and counts', () => {
    const result = rollupAggregates([
      {
        id: 1,
        status: 'generated',
        invoiceDate: '2024-01-01',
        grandTotal: 100_000,
        totalCommission: 1000,
      },
      {
        id: 2,
        status: 'draft',
        invoiceDate: '2024-02-01',
        grandTotal: 50_000,
        totalCommission: 500,
      },
      {
        id: 3,
        status: 'cancelled',
        invoiceDate: '2024-03-01',
        grandTotal: 25_000,
        totalCommission: 250,
      },
    ])
    expect(result.lifetimeInvested).toBe(100_000)
    expect(result.lifetimeCommission).toBe(1000)
    expect(result.invoiceCount).toBe(1)
  })

  it('sums multiple generated invoices and rounds to 2 decimals', () => {
    const result = rollupAggregates([
      {
        id: 1,
        status: 'generated',
        invoiceDate: '2024-01-01',
        grandTotal: 33.333,
        totalCommission: 1.111,
      },
      {
        id: 2,
        status: 'generated',
        invoiceDate: '2024-02-01',
        grandTotal: 66.667,
        totalCommission: 2.222,
      },
      {
        id: 3,
        status: 'generated',
        invoiceDate: '2024-03-01',
        grandTotal: 100,
        totalCommission: 3.333,
      },
    ])
    expect(result.lifetimeInvested).toBe(200)
    expect(result.lifetimeCommission).toBe(6.67)
    expect(result.invoiceCount).toBe(3)
  })

  it('computes firstPurchaseAt and lastPurchaseAt across generated invoices only', () => {
    const result = rollupAggregates([
      {
        id: 1,
        status: 'cancelled',
        invoiceDate: '2020-01-01',
        grandTotal: 1,
        totalCommission: 0,
      },
      {
        id: 2,
        status: 'generated',
        invoiceDate: '2024-06-15',
        grandTotal: 1,
        totalCommission: 0,
      },
      {
        id: 3,
        status: 'generated',
        invoiceDate: '2023-03-10',
        grandTotal: 1,
        totalCommission: 0,
      },
      {
        id: 4,
        status: 'draft',
        invoiceDate: '2025-01-01',
        grandTotal: 1,
        totalCommission: 0,
      },
    ])
    expect(result.firstPurchaseAt).toBe(
      new Date('2023-03-10').toISOString(),
    )
    expect(result.lastPurchaseAt).toBe(
      new Date('2024-06-15').toISOString(),
    )
  })

  it('coerces missing/null grandTotal and commission to 0', () => {
    const result = rollupAggregates([
      {
        id: 1,
        status: 'generated',
        invoiceDate: '2024-01-01',
        grandTotal: null,
        totalCommission: undefined,
      },
      {
        id: 2,
        status: 'generated',
        invoiceDate: '2024-02-01',
        grandTotal: 100,
        totalCommission: 5,
      },
    ])
    expect(result.lifetimeInvested).toBe(100)
    expect(result.lifetimeCommission).toBe(5)
  })

  it('ignores invalid invoiceDate strings when computing first/last', () => {
    const result = rollupAggregates([
      {
        id: 1,
        status: 'generated',
        invoiceDate: 'not-a-date',
        grandTotal: 50,
        totalCommission: 0,
      },
      {
        id: 2,
        status: 'generated',
        invoiceDate: '2024-05-05',
        grandTotal: 50,
        totalCommission: 0,
      },
    ])
    expect(result.firstPurchaseAt).toBe(
      new Date('2024-05-05').toISOString(),
    )
    expect(result.lastPurchaseAt).toBe(
      new Date('2024-05-05').toISOString(),
    )
    expect(result.lifetimeInvested).toBe(100)
  })
})

/* ─────────────── recomputeCustomerAggregates ─────────────── */

describe('recomputeCustomerAggregates', () => {
  type MockPayload = {
    find: ReturnType<typeof vi.fn>
    findByID: ReturnType<typeof vi.fn>
    findGlobal: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
  }

  const makePayload = (overrides: Partial<MockPayload> = {}): MockPayload => ({
    find: vi.fn().mockResolvedValue({ docs: [] }),
    findByID: vi.fn().mockResolvedValue({
      id: 1,
      segmentManualOverride: false,
      segment: 'starter',
    }),
    findGlobal: vi.fn().mockResolvedValue({
      segmentation: {
        vipMin: 50_000_000,
        highValueMin: 5_000_000,
        midValueMin: 500_000,
        inactiveAfterDays: 365,
      },
    }),
    update: vi.fn().mockResolvedValue({}),
    ...overrides,
  })

  it('writes rolled-up aggregates AND a recomputed segment when no override', async () => {
    const payload = makePayload({
      find: vi.fn().mockResolvedValue({
        docs: [
          {
            id: 11,
            status: 'generated',
            invoiceDate: new Date(
              Date.now() - 30 * 86_400_000,
            ).toISOString(),
            grandTotal: 6_000_000,
            totalCommission: 60_000,
          },
        ],
      }),
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await recomputeCustomerAggregates(1, payload as any)
    expect(payload.update).toHaveBeenCalledTimes(1)
    const call = payload.update.mock.calls[0]?.[0] as Record<string, unknown>
    expect(call.collection).toBe('customers')
    expect(call.id).toBe(1)
    const data = call.data as Record<string, unknown>
    expect(data.lifetimeInvested).toBe(6_000_000)
    expect(data.lifetimeCommission).toBe(60_000)
    expect(data.invoiceCount).toBe(1)
    expect(data.segment).toBe('high_value')
  })

  it('preserves the existing segment when segmentManualOverride is true', async () => {
    const payload = makePayload({
      find: vi.fn().mockResolvedValue({
        docs: [
          {
            id: 11,
            status: 'generated',
            invoiceDate: new Date().toISOString(),
            grandTotal: 100,
            totalCommission: 0,
          },
        ],
      }),
      findByID: vi.fn().mockResolvedValue({
        id: 1,
        segmentManualOverride: true,
        segment: 'vip',
      }),
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await recomputeCustomerAggregates(1, payload as any)
    const call = payload.update.mock.calls[0]?.[0] as Record<string, unknown>
    const data = call.data as Record<string, unknown>
    expect(data.segment).toBe('vip')
    expect(data.lifetimeInvested).toBe(100)
  })

  it('does not throw when the Payload layer rejects — failure must not block invoice save', async () => {
    const payload = makePayload({
      find: vi.fn().mockRejectedValue(new Error('db down')),
    })
    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recomputeCustomerAggregates(1, payload as any),
    ).resolves.toBeUndefined()
    expect(payload.update).not.toHaveBeenCalled()
  })

  it('drops a customer to "inactive" when last generated invoice is past the window', async () => {
    const longAgo = new Date(Date.now() - 400 * 86_400_000).toISOString()
    const payload = makePayload({
      find: vi.fn().mockResolvedValue({
        docs: [
          {
            id: 11,
            status: 'generated',
            invoiceDate: longAgo,
            grandTotal: 75_000_000,
            totalCommission: 100_000,
          },
        ],
      }),
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await recomputeCustomerAggregates(1, payload as any)
    const call = payload.update.mock.calls[0]?.[0] as Record<string, unknown>
    const data = call.data as Record<string, unknown>
    expect(data.segment).toBe('inactive')
  })
})
