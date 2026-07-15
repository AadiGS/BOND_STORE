import { describe, expect, it } from 'vitest'

import { priceDelta, priceWriteMode, skipReason } from './price-diff'

describe('priceDelta', () => {
  it('returns nulls when there is no previous price', () => {
    expect(priceDelta(null, 1000)).toEqual({ absDiff: null, pctDiff: null })
    expect(priceDelta(undefined, 1000)).toEqual({ absDiff: null, pctDiff: null })
  })

  it('computes an increase', () => {
    const { absDiff, pctDiff } = priceDelta(1000, 1010)
    expect(absDiff).toBeCloseTo(10, 6)
    expect(pctDiff).toBeCloseTo(1, 6)
  })

  it('computes a decrease as negative', () => {
    const { absDiff, pctDiff } = priceDelta(1000, 950)
    expect(absDiff).toBeCloseTo(-50, 6)
    expect(pctDiff).toBeCloseTo(-5, 6)
  })

  it('guards divide-by-zero on a zero previous price', () => {
    expect(priceDelta(0, 100)).toEqual({ absDiff: 100, pctDiff: null })
  })
})

describe('priceWriteMode', () => {
  const base = {
    previousPrice: 1000,
    newPrice: 1000,
    storedAccrued: 40,
    newAccrued: 40,
    storedDaysToNextCoupon: 100,
    newDaysToNextCoupon: 100,
  }

  it("returns 'full' when the price moves", () => {
    expect(priceWriteMode({ ...base, newPrice: 1001 })).toBe('full')
  })

  it("returns 'full' for a first-time price (no previous)", () => {
    expect(priceWriteMode({ ...base, previousPrice: null })).toBe('full')
  })

  it("returns 'time-only' when price is unchanged but accrued moved", () => {
    expect(priceWriteMode({ ...base, newAccrued: 40.25 })).toBe('time-only')
  })

  it("returns 'time-only' when price is unchanged but the countdown moved", () => {
    expect(priceWriteMode({ ...base, newDaysToNextCoupon: 99 })).toBe('time-only')
  })

  it("returns 'skip' when nothing changed (same-day re-run)", () => {
    expect(priceWriteMode(base)).toBe('skip')
  })

  it("returns 'skip' for a zero-coupon bond (no time fields) at an unchanged price", () => {
    expect(
      priceWriteMode({
        previousPrice: 800,
        newPrice: 800,
        storedAccrued: null,
        newAccrued: null,
        storedDaysToNextCoupon: null,
        newDaysToNextCoupon: null,
      }),
    ).toBe('skip')
  })
})

describe('skipReason', () => {
  const settlement = new Date(2026, 6, 18)
  const future = new Date(2030, 0, 1)

  it('flags a missing Target YTM', () => {
    expect(skipReason({ maturityDate: future }, settlement)).toBe(
      'Missing Target YTM',
    )
  })

  it('flags a missing maturity date', () => {
    expect(skipReason({ targetYtm: 9 }, settlement)).toBe('Missing maturity date')
  })

  it('flags a matured bond', () => {
    expect(
      skipReason({ targetYtm: 9, maturityDate: new Date(2020, 0, 1) }, settlement),
    ).toBe('Matured')
  })

  it('falls back to insufficient inputs when YTM + a future maturity are present', () => {
    // Has YTM and a future maturity but the engine still could not price it
    // (e.g. a periodic bond missing its first coupon date).
    expect(skipReason({ targetYtm: 9, maturityDate: future }, settlement)).toBe(
      'Insufficient inputs to price',
    )
  })
})
