import { describe, expect, it } from 'vitest'

import {
  accruedFromPeriod,
  bondPriceAt,
  calculateAccruedInterest,
  calculateCompoundedValue,
  calculateCumulativeYTM,
  calculateCurrentYield,
  calculateYTM,
  daysToNextCoupon,
  priceFromYTM,
} from './bond-math'

describe('calculateYTM', () => {
  it('matches the Muthoot example: 1000 face, 1021 price, 9.25% annual, 8y → ≈ 8.87%', () => {
    // 8-year tenor places YTM at ≈ 8.87% for these inputs via standard DCF.
    // (Short tenors at this premium would pull YTM well below 9.25%.)
    const ytm = calculateYTM({
      faceValue: 1000,
      pricePerBond: 1021,
      couponRate: 9.25,
      couponFrequency: 'annual',
      settlementDate: new Date('2024-10-15'),
      firstCouponDate: new Date('2025-10-15'),
      maturityDate: new Date('2032-10-15'),
    })
    expect(ytm).toBeGreaterThanOrEqual(8.82)
    expect(ytm).toBeLessThanOrEqual(8.92)
  })

  it('handles zero-coupon analytically off the stated maturity value', () => {
    // ZCB priced at 800, redeeming at 1000 (== face value here), 5y →
    // YTM = (1000/800)^(1/5)-1 ≈ 4.564%
    const ytm = calculateYTM({
      faceValue: 1000,
      pricePerBond: 800,
      couponRate: 0,
      couponFrequency: 'annual',
      settlementDate: new Date('2024-01-01'),
      maturityDate: new Date('2029-01-01'),
      maturityValue: 1000,
    })
    expect(ytm).toBeCloseTo(4.564, 1)
  })

  it('throws for a zero-coupon bond with no maturityValue given', () => {
    // Regression test: this used to silently fall back to faceValue, which
    // is wrong -- face value is not a zero-coupon bond's redemption amount.
    expect(() =>
      calculateYTM({
        faceValue: 1000,
        pricePerBond: 800,
        couponRate: 0,
        couponFrequency: 'annual',
        settlementDate: new Date('2024-01-01'),
        maturityDate: new Date('2029-01-01'),
      }),
    ).toThrowError(/maturityValue is required for zero-coupon YTM/)
  })

  it('a zero-coupon bond priced above face value is NOT automatically a negative yield', () => {
    // Real-world regression case: face 1,00,000, price 1,01,800 (above face),
    // maturity value 1,34,398, ~2.8 years. Using face value as the redemption
    // amount here would wrongly show a negative YTM (price > face value).
    // The real redemption amount makes this a healthy positive yield.
    const ytm = calculateYTM({
      faceValue: 100000,
      pricePerBond: 101800,
      couponRate: 0,
      couponFrequency: 'annual',
      settlementDate: new Date('2026-07-14'),
      maturityDate: new Date('2029-04-30'),
      maturityValue: 134398,
    })
    expect(ytm).toBeGreaterThan(9)
    expect(ytm).toBeLessThan(12)
  })

  it('throws when maturity is in the past', () => {
    expect(() =>
      calculateYTM({
        faceValue: 1000,
        pricePerBond: 1000,
        couponRate: 8,
        couponFrequency: 'annual',
        settlementDate: new Date('2026-01-01'),
        firstCouponDate: new Date('2024-01-01'),
        maturityDate: new Date('2025-01-01'),
      }),
    ).toThrowError(/Maturity date must be after settlement date/)
  })

  it('throws when price is non-positive', () => {
    expect(() =>
      calculateYTM({
        faceValue: 1000,
        pricePerBond: 0,
        couponRate: 8,
        couponFrequency: 'annual',
        settlementDate: new Date('2024-01-01'),
        firstCouponDate: new Date('2025-01-01'),
        maturityDate: new Date('2029-01-01'),
      }),
    ).toThrowError(/Price and face value must be positive/)
  })

  it('throws when firstCouponDate missing on coupon-bearing bond', () => {
    expect(() =>
      calculateYTM({
        faceValue: 1000,
        pricePerBond: 1000,
        couponRate: 8,
        couponFrequency: 'annual',
        settlementDate: new Date('2024-01-01'),
        maturityDate: new Date('2029-01-01'),
      }),
    ).toThrowError(/firstCouponDate is required/)
  })
})

describe('calculateCurrentYield', () => {
  it('returns 9.06% for 9.25% coupon on 1021 price, 1000 face', () => {
    const cy = calculateCurrentYield({
      couponRate: 9.25,
      faceValue: 1000,
      pricePerBond: 1021,
    })
    expect(cy).not.toBeNull()
    expect(cy!).toBeCloseTo(9.06, 1)
  })

  it('returns null for zero-coupon', () => {
    const cy = calculateCurrentYield({
      couponRate: 0,
      faceValue: 1000,
      pricePerBond: 800,
    })
    expect(cy).toBeNull()
  })

  it('throws on non-positive price', () => {
    expect(() =>
      calculateCurrentYield({ couponRate: 8, faceValue: 1000, pricePerBond: 0 }),
    ).toThrowError(/Price and face value must be positive/)
  })
})

describe('calculateAccruedInterest', () => {
  it('returns null for zero-coupon', () => {
    const acc = calculateAccruedInterest({
      faceValue: 1000,
      couponRate: 0,
      couponFrequency: 'annual',
      lastCouponDate: new Date('2024-01-01'),
      settlementDate: new Date('2024-07-01'),
    })
    expect(acc).toBeNull()
  })

  it('returns straight-line accrual mid-period', () => {
    // 9.25% annual on 1000 face = 92.5/year. After ~243 days from last coupon:
    // 92.5 * 243/365 ≈ 61.57
    const acc = calculateAccruedInterest({
      faceValue: 1000,
      couponRate: 9.25,
      couponFrequency: 'annual',
      lastCouponDate: new Date('2025-10-15'),
      settlementDate: new Date('2026-06-15'),
    })
    expect(acc).not.toBeNull()
    expect(acc!).toBeGreaterThan(60)
    expect(acc!).toBeLessThan(63)
  })
})

describe('daysToNextCoupon', () => {
  it('finds the next future coupon correctly', () => {
    const result = daysToNextCoupon({
      couponFrequency: 'annual',
      firstCouponDate: new Date('2025-10-15'),
      settlementDate: new Date('2026-06-15'),
      maturityDate: new Date('2032-10-15'),
    })
    expect(result.daysToNext).toBeGreaterThan(110)
    expect(result.daysToNext).toBeLessThan(130)
    expect(result.totalCouponsRemaining).toBe(7) // 2026..2032
  })
})

describe('calculateCompoundedValue', () => {
  it('compounds annually: 1000 face, 9% annual, ~8y ≈ 1992-1994', () => {
    // 1000 * (1.09)^8 ≈ 1992.56 on an idealized exact-8.000-year basis, but
    // this function uses Actual/365 day-counting (like the rest of this
    // file) -- 2024-01-01 to 2032-01-01 spans two leap years, pushing the
    // actual year-count slightly past 8.000, hence the wider band here.
    const value = calculateCompoundedValue({
      faceValue: 1000,
      couponRate: 9,
      compoundingFrequency: 'annual',
      fromDate: new Date('2024-01-01'),
      toDate: new Date('2032-01-01'),
    })
    expect(value).toBeGreaterThan(1992)
    expect(value).toBeLessThan(1994)
  })

  it('compounds quarterly more than annually at the same stated rate', () => {
    const annual = calculateCompoundedValue({
      faceValue: 1000,
      couponRate: 9,
      compoundingFrequency: 'annual',
      fromDate: new Date('2024-01-01'),
      toDate: new Date('2032-01-01'),
    })
    const quarterly = calculateCompoundedValue({
      faceValue: 1000,
      couponRate: 9,
      compoundingFrequency: 'quarterly',
      fromDate: new Date('2024-01-01'),
      toDate: new Date('2032-01-01'),
    })
    expect(quarterly).toBeGreaterThan(annual)
  })

  it('returns faceValue unchanged when fromDate === toDate', () => {
    const value = calculateCompoundedValue({
      faceValue: 1000,
      couponRate: 9,
      compoundingFrequency: 'annual',
      fromDate: new Date('2024-01-01'),
      toDate: new Date('2024-01-01'),
    })
    expect(value).toBeCloseTo(1000, 4)
  })

  it('throws when face value is non-positive', () => {
    expect(() =>
      calculateCompoundedValue({
        faceValue: 0,
        couponRate: 9,
        compoundingFrequency: 'annual',
        fromDate: new Date('2024-01-01'),
        toDate: new Date('2032-01-01'),
      }),
    ).toThrowError(/Face value must be positive/)
  })
})

describe('calculateCumulativeYTM', () => {
  it('recovers the compounding rate when bought at par (price === face value)', () => {
    // Bought at issue for face value; the whole return is the compounding
    // itself, so YTM should reconstruct the original 9% coupon rate.
    const maturityValue = calculateCompoundedValue({
      faceValue: 1000,
      couponRate: 9,
      compoundingFrequency: 'annual',
      fromDate: new Date('2024-01-01'),
      toDate: new Date('2032-01-01'),
    })
    const ytm = calculateCumulativeYTM({
      pricePerBond: 1000,
      maturityValue,
      settlementDate: new Date('2024-01-01'),
      maturityDate: new Date('2032-01-01'),
    })
    expect(ytm).toBeCloseTo(9, 1)
  })

  it('yields a higher YTM when bought below the compounded value', () => {
    const maturityValue = calculateCompoundedValue({
      faceValue: 1000,
      couponRate: 9,
      compoundingFrequency: 'annual',
      fromDate: new Date('2024-01-01'),
      toDate: new Date('2032-01-01'),
    })
    const ytm = calculateCumulativeYTM({
      pricePerBond: 950, // bought at a discount to the "par at issue" price
      maturityValue,
      settlementDate: new Date('2024-01-01'),
      maturityDate: new Date('2032-01-01'),
    })
    expect(ytm).toBeGreaterThan(9)
  })

  it('throws when maturity is not after settlement', () => {
    expect(() =>
      calculateCumulativeYTM({
        pricePerBond: 1000,
        maturityValue: 2000,
        settlementDate: new Date('2026-01-01'),
        maturityDate: new Date('2025-01-01'),
      }),
    ).toThrowError(/Maturity date must be after settlement date/)
  })
})

describe('priceFromYTM (discounting primitive)', () => {
  it('discounts a single terminal cashflow at annual compounding', () => {
    // 1000 due in exactly 1 year at 10% ⇒ PV = 909.09
    const price = priceFromYTM({
      remaining: [{ amount: 1000, days: 365 }],
      ytm: 10,
      compoundingPerYear: 1,
    })
    expect(price).toBeCloseTo(909.09, 1)
  })

  it('subtracts accrued interest to yield the clean price', () => {
    const dirty = priceFromYTM({
      remaining: [{ amount: 1000, days: 365 }],
      ytm: 10,
      compoundingPerYear: 1,
    })
    const clean = priceFromYTM({
      remaining: [{ amount: 1000, days: 365 }],
      ytm: 10,
      compoundingPerYear: 1,
      accruedInterest: 9,
    })
    expect(dirty - clean).toBeCloseTo(9, 6)
  })
})

describe('bondPriceAt (YTM → Price inversion)', () => {
  const settlement = new Date('2024-10-15')

  it('recovers the price a coupon bond was quoted at (round-trip)', () => {
    // Solve YTM from a known price, then price back from that YTM.
    const ytm = calculateYTM({
      faceValue: 1000,
      pricePerBond: 1021,
      couponRate: 9.25,
      couponFrequency: 'annual',
      settlementDate: settlement,
      firstCouponDate: new Date('2025-10-15'),
      maturityDate: new Date('2032-10-15'),
    })
    const { price } = bondPriceAt(
      {
        payoutStructure: 'fixed_periodic',
        faceValue: 1000,
        couponRate: 9.25,
        couponFrequency: 'annual',
        firstCouponDate: new Date('2025-10-15'),
        maturityDate: new Date('2032-10-15'),
        targetYtm: ytm,
      },
      settlement,
    )
    expect(price).not.toBeNull()
    expect(price!).toBeCloseTo(1021, 0)
  })

  it('recovers a cumulative bond price (round-trip)', () => {
    const maturityValue = calculateCompoundedValue({
      faceValue: 1000,
      couponRate: 9,
      compoundingFrequency: 'annual',
      fromDate: new Date('2024-01-01'),
      toDate: new Date('2032-01-01'),
    })
    const ytm = calculateCumulativeYTM({
      pricePerBond: 1000,
      maturityValue,
      settlementDate: settlement,
      maturityDate: new Date('2032-01-01'),
    })
    const { price } = bondPriceAt(
      {
        payoutStructure: 'cumulative',
        maturityValue,
        maturityDate: new Date('2032-01-01'),
        targetYtm: ytm,
      },
      settlement,
    )
    expect(price!).toBeCloseTo(1000, 0)
  })

  it('moves price inversely to YTM', () => {
    const base = {
      payoutStructure: 'fixed_periodic' as const,
      faceValue: 1000,
      couponRate: 9,
      couponFrequency: 'annual' as const,
      firstCouponDate: new Date('2025-10-15'),
      maturityDate: new Date('2032-10-15'),
    }
    const low = bondPriceAt({ ...base, targetYtm: 7 }, settlement).price!
    const high = bondPriceAt({ ...base, targetYtm: 11 }, settlement).price!
    expect(low).toBeGreaterThan(high)
  })

  it('returns null price when Target YTM is missing', () => {
    const { price } = bondPriceAt(
      {
        payoutStructure: 'fixed_periodic',
        faceValue: 1000,
        couponRate: 9,
        couponFrequency: 'annual',
        firstCouponDate: new Date('2025-10-15'),
        maturityDate: new Date('2032-10-15'),
      },
      settlement,
    )
    expect(price).toBeNull()
  })

  it('returns null price for a matured bond', () => {
    const { price, daysToMaturity } = bondPriceAt(
      {
        payoutStructure: 'cumulative',
        maturityValue: 1500,
        maturityDate: new Date('2020-01-01'),
        targetYtm: 9,
      },
      settlement,
    )
    expect(price).toBeNull()
    expect(daysToMaturity).toBe(0)
  })

  it('prices a Variable Periodic bond via the same engine path', () => {
    const variable = {
      payoutStructure: 'variable_periodic' as const,
      faceValue: 1000,
      couponFrequency: 'annual' as const,
      firstCouponDate: new Date(2025, 5, 15),
      maturityDate: new Date(2028, 5, 15),
      couponRateSchedule: [
        { effectiveFrom: new Date(2025, 0, 1), couponRate: 8 },
        { effectiveFrom: new Date(2027, 0, 1), couponRate: 9 },
      ],
    }
    const low = bondPriceAt({ ...variable, targetYtm: 7 }, settlement).price!
    const high = bondPriceAt({ ...variable, targetYtm: 11 }, settlement).price!
    expect(low).toBeGreaterThan(0)
    expect(low).toBeGreaterThan(high) // price moves inversely to YTM
  })
})

describe('accruedFromPeriod', () => {
  it('matches the old rate-based accrual on a flat-rate annual bond', () => {
    const periodStart = new Date(2025, 5, 15)
    const periodEnd = new Date(2026, 5, 15)
    const settlement = new Date(2026, 1, 15)
    const couponAmount = 90 // 9% of 1000, annual

    const fromPeriod = accruedFromPeriod({
      couponAmount,
      periodStart,
      periodEnd,
      settlement,
    })
    const rateBased = calculateAccruedInterest({
      faceValue: 1000,
      couponRate: 9,
      couponFrequency: 'annual',
      lastCouponDate: periodStart,
      settlementDate: settlement,
    })
    expect(fromPeriod).toBeCloseTo(rateBased!, 4)
  })

  it('is zero at the period start and the full coupon at the period end', () => {
    const periodStart = new Date(2025, 5, 15)
    const periodEnd = new Date(2026, 5, 15)
    expect(
      accruedFromPeriod({ couponAmount: 90, periodStart, periodEnd, settlement: periodStart }),
    ).toBeCloseTo(0, 6)
    expect(
      accruedFromPeriod({ couponAmount: 90, periodStart, periodEnd, settlement: periodEnd }),
    ).toBeCloseTo(90, 6)
  })
})
