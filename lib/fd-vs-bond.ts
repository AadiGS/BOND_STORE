/**
 * FD vs Bond post-tax comparison.
 *
 * Scope (v1):
 *   - Tenure = bond maturity. No mid-life sale modelled.
 *   - FD: simple interest accrual at the stated rate over `tenureYears`,
 *     taxed each year at the slab. With "reinvest at same rate" we instead
 *     compound annually at the same rate.
 *   - Bond: coupon income each year (also compounded or simple per
 *     `reinvestment`), redeems at face value at maturity (capital gain/loss
 *     vs invested principal). Coupon taxed at slab; capital gain/loss
 *     reported separately (LTCG flat 10% on listed bonds held > 1 year per
 *     the simplified treatment requested in the spec; otherwise STCG at
 *     slab).
 *   - Senior Citizen: 30% slab, but section 80TTB grants a ₹50,000
 *     deduction on FD interest (across all tenure years combined for
 *     simplicity; the limit is annual in reality, but the FY-bucketing is
 *     out of scope here).
 *
 * Effective post-tax yield is computed as the simple annualised rate that
 * grows the principal to the post-tax terminal value:
 *
 *   yield = (terminalValue / principal)^(1/tenureYears) − 1
 *
 * Pure function — no I/O, no Date, no mutation of inputs.
 */

export type TaxBracket = 'slab_5' | 'slab_20' | 'slab_30' | 'senior_citizen'

export const TAX_BRACKETS: { value: TaxBracket; label: string; rate: number }[] = [
  { value: 'slab_5', label: '5% slab', rate: 0.05 },
  { value: 'slab_20', label: '20% slab', rate: 0.2 },
  { value: 'slab_30', label: '30% slab', rate: 0.3 },
  { value: 'senior_citizen', label: 'Senior Citizen (30% slab + 80TTB ₹50k FD relief)', rate: 0.3 },
]

const slabRate = (b: TaxBracket): number =>
  TAX_BRACKETS.find((t) => t.value === b)?.rate ?? 0.3

const SECTION_80TTB_LIMIT = 50_000
const LTCG_LISTED_BOND_RATE = 0.1
const LTCG_HOLDING_PERIOD_YEARS = 1

export type Reinvestment = 'reinvest_same_rate' | 'no_reinvestment'

export type FDvsBondInputs = {
  amount: number
  tenureYears: number
  fdRate: number // % p.a.
  bondCoupon: number // % p.a.
  bondYTM: number // % p.a. (indicative) — used to imply the price paid per ₹100 face
  taxBracket: TaxBracket
  reinvestment: Reinvestment
}

export type FDResult = {
  totalEarnings: number
  taxOnInterest: number
  postTaxEarnings: number
  effectivePostTaxYield: number // %
}

export type BondResult = {
  couponEarnings: number
  capitalGainLoss: number
  taxOnCoupon: number
  ltcgOnCapitalGain: number
  postTaxEarnings: number
  effectivePostTaxYield: number // %
}

export type FDvsBondResult = {
  fd: FDResult
  bond: BondResult
  comparison: {
    winner: 'fd' | 'bond' | 'tie'
    /** Absolute difference in post-tax INR earnings between the two. */
    deltaAmount: number
  }
}

const annualisedYield = (
  principal: number,
  terminal: number,
  years: number,
): number => {
  if (principal <= 0 || years <= 0) return 0
  if (terminal <= 0) return -100
  return (Math.pow(terminal / principal, 1 / years) - 1) * 100
}

const computeFD = (
  inputs: FDvsBondInputs,
): FDResult => {
  const { amount, tenureYears, fdRate, taxBracket, reinvestment } = inputs
  const rate = fdRate / 100

  // Pre-tax growth.
  const totalEarnings =
    reinvestment === 'reinvest_same_rate'
      ? amount * (Math.pow(1 + rate, tenureYears) - 1)
      : amount * rate * tenureYears

  // Tax: slab on full interest, less 80TTB for senior citizens (capped).
  const slab = slabRate(taxBracket)
  const taxableInterest =
    taxBracket === 'senior_citizen'
      ? Math.max(0, totalEarnings - SECTION_80TTB_LIMIT)
      : totalEarnings
  const taxOnInterest = taxableInterest * slab

  const postTaxEarnings = totalEarnings - taxOnInterest
  const terminal = amount + postTaxEarnings
  const effectivePostTaxYield = annualisedYield(amount, terminal, tenureYears)

  return {
    totalEarnings,
    taxOnInterest,
    postTaxEarnings,
    effectivePostTaxYield,
  }
}

const computeBond = (
  inputs: FDvsBondInputs,
): BondResult => {
  const { amount, tenureYears, bondCoupon, bondYTM, taxBracket, reinvestment } =
    inputs
  const coupon = bondCoupon / 100
  const ytm = bondYTM / 100

  // Imply price per ₹100 face from coupon vs YTM using a flat-yield approx:
  //   PV of annual coupon stream + redemption = price.
  // Annual frequency assumed for the comparison since the user inputs are
  // both annualized; this is good enough for an "indicative comparison" at
  // listing-tier UX. A bond trading exactly at par when coupon == YTM is the
  // sanity check (see test).
  const m = 1
  let pricePer100 = 0
  if (ytm <= 0) {
    pricePer100 = 100 + coupon * 100 * tenureYears // degenerate; ytm=0 → simple sum
  } else {
    const annuityFactor = (1 - Math.pow(1 + ytm / m, -tenureYears * m)) / (ytm / m)
    pricePer100 = coupon * 100 * annuityFactor + 100 / Math.pow(1 + ytm / m, tenureYears * m)
  }
  const facePurchased = (amount / pricePer100) * 100

  // Per-period coupon income on face purchased.
  const annualCoupon = (coupon * facePurchased)
  const couponEarnings =
    reinvestment === 'reinvest_same_rate'
      ? annualCoupon * ((Math.pow(1 + coupon, tenureYears) - 1) / coupon || tenureYears)
      : annualCoupon * tenureYears

  // Capital gain/loss = (face redeemed) − (price paid). With our price model,
  // a premium bond (coupon > ytm) loses capital and vice-versa.
  const redemption = facePurchased
  const capitalGainLoss = redemption - amount

  const slab = slabRate(taxBracket)
  const taxOnCoupon = couponEarnings * slab

  // LTCG: only positive long-term gains are taxed; losses do not produce a
  // refund in this comparison (could be set off in real filings; out of scope).
  const ltcgOnCapitalGain =
    capitalGainLoss > 0 && tenureYears > LTCG_HOLDING_PERIOD_YEARS
      ? capitalGainLoss * LTCG_LISTED_BOND_RATE
      : capitalGainLoss > 0
        ? capitalGainLoss * slab // STCG at slab if held ≤ 1 yr
        : 0

  const postTaxEarnings =
    couponEarnings - taxOnCoupon + capitalGainLoss - ltcgOnCapitalGain
  const terminal = amount + postTaxEarnings
  const effectivePostTaxYield = annualisedYield(amount, terminal, tenureYears)

  return {
    couponEarnings,
    capitalGainLoss,
    taxOnCoupon,
    ltcgOnCapitalGain,
    postTaxEarnings,
    effectivePostTaxYield,
  }
}

export const computeFDvsBond = (inputs: FDvsBondInputs): FDvsBondResult => {
  if (inputs.amount <= 0) throw new Error('Investment amount must be positive.')
  if (inputs.tenureYears <= 0) throw new Error('Tenure must be positive.')
  if (inputs.fdRate < 0 || inputs.bondCoupon < 0 || inputs.bondYTM < 0) {
    throw new Error('Rates must be non-negative.')
  }

  const fd = computeFD(inputs)
  const bond = computeBond(inputs)

  const delta = Math.abs(bond.postTaxEarnings - fd.postTaxEarnings)
  // Round to ₹1 to decide "tie"; sub-rupee differences are noise from the
  // coupon-reinvest compounding approximation.
  const winner: 'fd' | 'bond' | 'tie' =
    delta < 1
      ? 'tie'
      : bond.postTaxEarnings > fd.postTaxEarnings
        ? 'bond'
        : 'fd'

  return {
    fd,
    bond,
    comparison: { winner, deltaAmount: delta },
  }
}
