import { describe, expect, it } from 'vitest'

import { refreshBondMath } from './bond-refresh'

const baseBond = {
  isin: 'INE000000001',
  slug: 'test-bond',
  faceValue: 1000,
  couponRate: 9.25,
  payoutFrequency: 'annual',
  payoutStructure: 'fixed_periodic',
  targetYtm: 8.9,
  maturityDate: (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() + 5)
    return d.toISOString()
  })(),
  // Published values — served verbatim (render never reprices; the daily
  // price-refresh job is the only writer of price).
  pricePerBond: 1013.42,
  ytmComputed: 8.9,
  currentYieldComputed: 9.13,
  accruedInterestComputed: 4.05,
  tenureRemainingDays: 9999,
}

describe('refreshBondMath (Phase 2 — countdown only)', () => {
  it('replaces tenureRemainingDays with today-relative value', () => {
    const out = refreshBondMath(baseBond)
    expect(out.tenureRemainingDays).toBeGreaterThan(1800)
    expect(out.tenureRemainingDays).toBeLessThan(1830)
  })

  it('never overwrites the published price or its derived fields', () => {
    const out = refreshBondMath(baseBond)
    expect(out.pricePerBond).toBe(1013.42)
    expect(out.ytmComputed).toBe(8.9)
    expect(out.currentYieldComputed).toBe(9.13)
    expect(out.accruedInterestComputed).toBe(4.05)
  })

  it('returns bond unchanged when maturityDate is missing', () => {
    const noMaturity = { ...baseBond, maturityDate: undefined }
    const out = refreshBondMath(noMaturity)
    expect(out).toBe(noMaturity) // identity
  })

  it('does not mutate the input bond', () => {
    const snapshot = JSON.stringify(baseBond)
    refreshBondMath(baseBond)
    expect(JSON.stringify(baseBond)).toBe(snapshot)
  })

  it('is deterministic across reruns', () => {
    const a = refreshBondMath(baseBond)
    const b = refreshBondMath(baseBond)
    expect(a.tenureRemainingDays).toBe(b.tenureRemainingDays)
  })
})
