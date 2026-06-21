import { describe, expect, it } from 'vitest'

import { computeFDvsBond } from './fd-vs-bond'

describe('computeFDvsBond', () => {
  it('par-coupon bond at same rate as FD yields ~same pre-tax earnings', () => {
    // When bondCoupon == bondYTM == fdRate and reinvestment is the same,
    // a par bond is economically identical to an FD pre-tax (we ignore the
    // typical FD compounding-frequency edge here since both run yearly).
    const r = computeFDvsBond({
      amount: 500_000,
      tenureYears: 5,
      fdRate: 8,
      bondCoupon: 8,
      bondYTM: 8,
      taxBracket: 'slab_30',
      reinvestment: 'no_reinvestment',
    })
    // No capital gain since bond is at par.
    expect(Math.abs(r.bond.capitalGainLoss)).toBeLessThan(1)
    // FD and bond post-tax earnings should be within a rupee.
    expect(r.comparison.winner).toBe('tie')
  })

  it('higher tax bracket reduces FD post-tax earnings more than lower bracket', () => {
    const base = {
      amount: 500_000,
      tenureYears: 5,
      fdRate: 7,
      bondCoupon: 9,
      bondYTM: 9,
      reinvestment: 'no_reinvestment' as const,
    }
    const low = computeFDvsBond({ ...base, taxBracket: 'slab_5' })
    const high = computeFDvsBond({ ...base, taxBracket: 'slab_30' })
    expect(low.fd.postTaxEarnings).toBeGreaterThan(high.fd.postTaxEarnings)
    expect(low.fd.taxOnInterest).toBeLessThan(high.fd.taxOnInterest)
  })

  it('LTCG flat 10% applies on positive capital gain when tenure > 1 year', () => {
    // Discount bond (coupon < YTM) → capital gain. 5y tenure → LTCG.
    const r = computeFDvsBond({
      amount: 500_000,
      tenureYears: 5,
      fdRate: 7,
      bondCoupon: 6,
      bondYTM: 9,
      taxBracket: 'slab_30',
      reinvestment: 'no_reinvestment',
    })
    expect(r.bond.capitalGainLoss).toBeGreaterThan(0)
    // ltcg = capitalGain * 10%, not slab rate
    expect(r.bond.ltcgOnCapitalGain).toBeCloseTo(
      r.bond.capitalGainLoss * 0.1,
      0,
    )
  })

  it('STCG at slab applies on positive capital gain when tenure <= 1 year', () => {
    const r = computeFDvsBond({
      amount: 500_000,
      tenureYears: 1,
      fdRate: 7,
      bondCoupon: 6,
      bondYTM: 9,
      taxBracket: 'slab_30',
      reinvestment: 'no_reinvestment',
    })
    // capital gain > 0; tax = slab 30% (not 10%)
    expect(r.bond.capitalGainLoss).toBeGreaterThan(0)
    expect(r.bond.ltcgOnCapitalGain).toBeCloseTo(
      r.bond.capitalGainLoss * 0.3,
      0,
    )
  })

  it('Senior Citizen gets 80TTB ₹50k relief on FD interest', () => {
    // 5 lakh × 8% × 5y = 2 lakh FD interest. SC: taxable = 2,00,000 - 50,000 = 1,50,000
    // Tax = 1,50,000 × 30% = 45,000 (vs regular 30% slab: 60,000).
    const inputs = {
      amount: 500_000,
      tenureYears: 5,
      fdRate: 8,
      bondCoupon: 9,
      bondYTM: 9,
      reinvestment: 'no_reinvestment' as const,
    }
    const sc = computeFDvsBond({ ...inputs, taxBracket: 'senior_citizen' })
    const regular = computeFDvsBond({ ...inputs, taxBracket: 'slab_30' })
    expect(sc.fd.totalEarnings).toBeCloseTo(regular.fd.totalEarnings, 0)
    expect(sc.fd.taxOnInterest).toBeLessThan(regular.fd.taxOnInterest)
    // 80TTB cap is 50k @ 30% = 15k tax saved.
    expect(regular.fd.taxOnInterest - sc.fd.taxOnInterest).toBeCloseTo(
      50_000 * 0.3,
      0,
    )
  })

  it('throws on non-positive amount or tenure', () => {
    const base = {
      amount: 100_000,
      tenureYears: 5,
      fdRate: 7,
      bondCoupon: 9,
      bondYTM: 9.5,
      taxBracket: 'slab_30' as const,
      reinvestment: 'no_reinvestment' as const,
    }
    expect(() => computeFDvsBond({ ...base, amount: 0 })).toThrowError(
      /Investment amount/,
    )
    expect(() => computeFDvsBond({ ...base, tenureYears: 0 })).toThrowError(
      /Tenure/,
    )
  })

  it('declares a winner when post-tax earnings differ materially', () => {
    // High-coupon bond at premium YTM should beat a low FD rate post-tax
    // for a 30% slab investor over 5y.
    const r = computeFDvsBond({
      amount: 500_000,
      tenureYears: 5,
      fdRate: 6,
      bondCoupon: 9,
      bondYTM: 9.5,
      taxBracket: 'slab_30',
      reinvestment: 'no_reinvestment',
    })
    expect(r.comparison.winner).toBe('bond')
    expect(r.comparison.deltaAmount).toBeGreaterThan(1)
  })
})
