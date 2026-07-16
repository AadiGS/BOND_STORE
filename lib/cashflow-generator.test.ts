import { describe, expect, it } from 'vitest'

import {
  cashflowSummary,
  currentCouponPeriod,
  dayDiff,
  generateSchedule,
  getSettlementDate,
  nextCoupon,
  remainingSchedule,
} from './cashflow-generator'

// Local calendar formatting — the generator works in local midnight (matching
// the rest of bond-math), so compare on local Y-M-D rather than toISOString(),
// which would shift a day in timezones ahead of UTC.
const ymd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`

const annualBond = {
  payoutStructure: 'fixed_periodic',
  faceValue: 1000,
  couponRate: 9,
  couponFrequency: 'annual' as const,
  firstCouponDate: new Date(2025, 5, 15),
  maturityDate: new Date(2030, 5, 15),
  recordDateOffsetDays: 15,
}

describe('getSettlementDate', () => {
  it('is today + 2 calendar days by default', () => {
    expect(dayDiff(new Date(), getSettlementDate())).toBe(2)
  })
})

describe('generateSchedule — fixed periodic', () => {
  it('emits one row per coupon date through maturity', () => {
    const rows = generateSchedule(annualBond)
    // 2025..2030 inclusive = 6 rows.
    expect(rows).toHaveLength(6)
    expect(ymd(rows[0]!.date)).toBe('2025-06-15')
    expect(ymd(rows[5]!.date)).toBe('2030-06-15')
  })

  it('sets record date = payment date − offset on every coupon', () => {
    const rows = generateSchedule(annualBond)
    for (const r of rows) {
      expect(r.recordDate).not.toBeNull()
      expect(dayDiff(r.recordDate!, r.date)).toBe(15)
    }
  })

  it('folds redemption onto the maturity row', () => {
    const rows = generateSchedule(annualBond)
    const last = rows[rows.length - 1]!
    expect(last.couponAmount).toBeCloseTo(90, 6) // 9% of 1000
    expect(last.redemptionAmount).toBe(1000)
    expect(last.amount).toBeCloseTo(1090, 6)
    // Non-maturity rows carry only the coupon.
    expect(rows[0]!.redemptionAmount).toBe(0)
    expect(rows[0]!.amount).toBeCloseTo(90, 6)
  })

  it('exposes the flat coupon rate on every row', () => {
    const rows = generateSchedule(annualBond)
    expect(rows.every((r) => r.couponRate === 9)).toBe(true)
  })
})

describe('cashflowSummary', () => {
  const settlement = new Date(2027, 0, 1) // after 2025 + 2026 coupons

  it('aggregates the remaining schedule (counts / sums / next / final)', () => {
    const s = cashflowSummary(annualBond, settlement)
    expect(s.remainingCouponPayments).toBe(4) // 2027..2030
    expect(ymd(s.nextInterestPaymentDate!)).toBe('2027-06-15')
    expect(ymd(s.nextRecordDate!)).toBe('2027-05-31') // 15 days before
    expect(ymd(s.finalRedemptionDate!)).toBe('2030-06-15')
    expect(s.remainingPrincipal).toBe(1000)
    expect(s.totalRemainingCashflows).toBeCloseTo(90 * 4 + 1000, 6) // 1360
  })

  it('zero-coupon / cumulative: no coupons, principal is the redemption value', () => {
    const s = cashflowSummary(
      {
        payoutStructure: 'zero_coupon',
        maturityDate: new Date('2030-01-01'),
        maturityValue: 1500,
      },
      new Date('2027-01-01'),
    )
    expect(s.remainingCouponPayments).toBe(0)
    expect(s.nextInterestPaymentDate).toBeNull()
    expect(s.remainingPrincipal).toBe(1500)
    expect(s.totalRemainingCashflows).toBe(1500)
  })
})

describe('generateSchedule — at maturity structures', () => {
  it('zero-coupon returns a single terminal redemption cashflow', () => {
    const rows = generateSchedule({
      payoutStructure: 'zero_coupon',
      maturityDate: new Date('2030-01-01'),
      maturityValue: 1500,
    })
    expect(rows).toHaveLength(1)
    expect(rows[0]!.amount).toBe(1500)
    expect(rows[0]!.couponAmount).toBe(0)
    expect(rows[0]!.recordDate).toBeNull()
  })

  it('cumulative uses the maturity value as the sole cashflow', () => {
    const rows = generateSchedule({
      payoutStructure: 'cumulative',
      maturityDate: new Date('2032-01-01'),
      maturityValue: 1992,
    })
    expect(rows).toHaveLength(1)
    expect(rows[0]!.redemptionAmount).toBe(1992)
  })
})

describe('remainingSchedule — elapsed coupons dropped, never redistributed (GOAL 3)', () => {
  it('drops coupons on or before settlement and keeps the rest intact', () => {
    // Settlement after the 2025 and 2026 coupons.
    const settlement = new Date(2027, 0, 1)
    const remaining = remainingSchedule(annualBond, settlement)
    // 2027, 2028, 2029, 2030 remain.
    expect(remaining).toHaveLength(4)
    expect(remaining.every((r) => !r.isPast)).toBe(true)
    expect(ymd(remaining[0]!.date)).toBe('2027-06-15')
    // Coupon amounts are unchanged — no redistribution of the elapsed coupons.
    for (const r of remaining.slice(0, -1)) {
      expect(r.couponAmount).toBeCloseTo(90, 6)
      expect(r.redemptionAmount).toBe(0)
    }
    const last = remaining[remaining.length - 1]!
    expect(last.amount).toBeCloseTo(1090, 6)
  })

  it('excludes a coupon falling exactly on the settlement date', () => {
    const remaining = remainingSchedule(annualBond, new Date(2027, 5, 15))
    expect(ymd(remaining[0]!.date)).toBe('2028-06-15')
  })
})

describe('nextCoupon', () => {
  it('returns the first remaining coupon and the count remaining', () => {
    const settlement = new Date(2027, 0, 1)
    const nc = nextCoupon(annualBond, settlement)
    expect(nc).not.toBeNull()
    expect(ymd(nc!.date)).toBe('2027-06-15')
    expect(nc!.couponsRemaining).toBe(4)
    expect(nc!.daysTo).toBe(dayDiff(settlement, nc!.date))
  })

  it('returns null for an at-maturity structure', () => {
    const nc = nextCoupon(
      {
        payoutStructure: 'zero_coupon',
        maturityDate: new Date('2030-01-01'),
        maturityValue: 1500,
      },
      new Date('2027-01-01'),
    )
    expect(nc).toBeNull()
  })
})

describe('generateSchedule — variable periodic (by coupon period)', () => {
  // 8% until 2027, 9% from 2027. Annual coupons 2025..2028, maturity 2028.
  const variableBond = {
    payoutStructure: 'variable_periodic',
    faceValue: 1000,
    couponFrequency: 'annual' as const,
    firstCouponDate: new Date(2025, 5, 15),
    maturityDate: new Date(2028, 5, 15),
    recordDateOffsetDays: 15,
    couponRateSchedule: [
      { effectiveFrom: new Date(2025, 0, 1), couponRate: 8 },
      { effectiveFrom: new Date(2027, 0, 1), couponRate: 9 },
    ],
  }

  it('applies each rate to the coupon whose period STARTS on/after its effective date', () => {
    const rows = generateSchedule(variableBond)
    // 4 coupons: 2025, 2026, 2027 (period starts 2026 → still 8%), 2028
    // (period starts 2027-06-15 → 9%, redemption folded).
    expect(rows).toHaveLength(4)
    expect(rows[0]!.couponAmount).toBeCloseTo(80, 6) // 8%
    expect(rows[1]!.couponAmount).toBeCloseTo(80, 6)
    expect(rows[2]!.couponAmount).toBeCloseTo(80, 6) // transition coupon: OLD rate
    expect(rows[3]!.couponAmount).toBeCloseTo(90, 6) // 9%, first period starting after step
    expect(rows[3]!.redemptionAmount).toBe(1000)
    expect(rows[3]!.amount).toBeCloseTo(1090, 6)
  })

  it('exposes the applicable coupon rate on each row (steps per period)', () => {
    const rows = generateSchedule(variableBond)
    expect(rows.map((r) => r.couponRate)).toEqual([8, 8, 8, 9])
  })

  it('still generates record dates = payment − offset for every coupon', () => {
    const rows = generateSchedule(variableBond)
    for (const r of rows) expect(dayDiff(r.recordDate!, r.date)).toBe(15)
  })

  it('returns nothing when a variable bond has no rate schedule', () => {
    const rows = generateSchedule({ ...variableBond, couponRateSchedule: [] })
    expect(rows).toHaveLength(0)
  })

  it('drops elapsed coupons without redistributing (GOAL 3)', () => {
    const remaining = remainingSchedule(variableBond, new Date(2026, 11, 1))
    // 2027 and 2028 coupons remain; amounts unchanged (80 then 1090).
    expect(remaining).toHaveLength(2)
    expect(remaining[0]!.couponAmount).toBeCloseTo(80, 6)
    expect(remaining[1]!.amount).toBeCloseTo(1090, 6)
  })

  it('currentCouponPeriod reports the accruing coupon + its period bounds', () => {
    const p = currentCouponPeriod(variableBond, new Date(2026, 11, 1))
    expect(p).not.toBeNull()
    // Next coupon is 2027-06-15 (period 2026-06-15 → 2027-06-15), 8%.
    expect(ymd(p!.periodEnd)).toBe('2027-06-15')
    expect(ymd(p!.periodStart)).toBe('2026-06-15')
    expect(p!.couponAmount).toBeCloseTo(80, 6)
  })
})
