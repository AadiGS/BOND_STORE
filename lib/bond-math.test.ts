import { describe, expect, it } from 'vitest'

import {
  calculateAccruedInterest,
  calculateCurrentYield,
  calculateYTM,
  daysToNextCoupon,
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

  it('handles zero-coupon analytically', () => {
    // ZCB at face 1000, price 800, 5y → YTM = (1000/800)^(1/5)-1 ≈ 4.564%
    const ytm = calculateYTM({
      faceValue: 1000,
      pricePerBond: 800,
      couponRate: 0,
      couponFrequency: 'annual',
      settlementDate: new Date('2024-01-01'),
      maturityDate: new Date('2029-01-01'),
    })
    expect(ytm).toBeCloseTo(4.564, 1)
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
