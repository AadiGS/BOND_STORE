/**
 * Pricing Engine — the ONLY home for a bond's financial formulas.
 *
 * The architecture runs YTM → Price: an admin fixes a Target YTM, and today's
 * price is derived from it, the current date, and the REMAINING future
 * cashflows (which come from the Cashflow Generator, the single source of truth
 * for cashflows). Price floats day to day; YTM stays fixed. We never derive YTM
 * from price for pricing purposes.
 *
 * Every consumer — the Bonds collection hook, render-time refresh, the admin
 * live preview, future scheduled jobs / APIs / frontend — calls the SAME
 * functions here. No pricing formula is ever re-implemented at a call site.
 *
 * The discounting primitive (`priceFromYTM`) is structure-agnostic: it discounts
 * whatever future cashflows it is handed. Only the generator knows whether those
 * came from a Fixed Periodic, Zero Coupon, Cumulative, or (next phase) Variable
 * Periodic bond.
 *
 * Day count basis is Actual/365 throughout. All functions are pure.
 *
 * (`calculateYTM` and friends still solve YTM FROM price — they back the public
 * YTM calculator and the round-trip tests, not the pricing path.)
 */

import {
  addMonths,
  type BondCashflowInput,
  type CouponFrequency,
  currentCouponPeriod,
  dayDiff,
  FREQUENCY_MONTHS,
  FREQUENCY_PER_YEAR,
  generateCouponSchedule,
  getSettlementDate,
  nextCoupon,
  previousCouponDate,
  remainingSchedule,
  stripTime,
  toDiscountable,
} from './cashflow-generator'

export type { CouponFrequency }
export { getSettlementDate }

/**
 * Present value of a list of cashflows discounted at `yieldDecimal`, compounded
 * `m` times a year, Actual/365. This is the shared discounting primitive.
 */
const pvAtYield = (
  cashflows: { amount: number; days: number }[],
  yieldDecimal: number,
  m: number,
): number =>
  cashflows.reduce((sum, cf) => {
    const t = cf.days / 365
    return sum + cf.amount / Math.pow(1 + yieldDecimal / m, m * t)
  }, 0)

/**
 * Today's clean price from a fixed YTM and a set of remaining future cashflows.
 * Structure-agnostic — it discounts whatever it is given:
 *
 *   dirtyPrice = Σ cf / (1 + ytm/m)^(m·t)
 *   cleanPrice = dirtyPrice − accruedInterest
 *
 * @param remaining          Future cashflows as {amount, days-from-settlement}.
 * @param ytm                Target YTM as a percentage (e.g. 8.9 for 8.9%).
 * @param compoundingPerYear m — coupons/year for periodic; 1 for at-maturity.
 * @param accruedInterest    Subtracted to yield the clean (quoted) price; 0 when
 *                           there is no interim accrual (zero-coupon/cumulative).
 */
export function priceFromYTM(params: {
  remaining: { amount: number; days: number }[]
  ytm: number
  compoundingPerYear: number
  accruedInterest?: number
}): number {
  const { remaining, ytm, compoundingPerYear, accruedInterest = 0 } = params
  const dirty = pvAtYield(remaining, ytm / 100, compoundingPerYear)
  return dirty - accruedInterest
}

/**
 * One-shot snapshot of every price-derived bond metric as of `settlement`,
 * computed from the fixed Target YTM. This is the SINGLE entry point the hook,
 * the render refresh, and the admin preview all use — obtain `settlement` from
 * `getSettlementDate()` so the whole platform prices to the same date.
 *
 * Returns `price: null` when inputs are insufficient (missing YTM / maturity /
 * redemption value, or a matured bond) rather than a misleading number.
 */
export function bondPriceAt(
  bond: BondCashflowInput & { targetYtm?: number | null },
  settlement: Date,
): {
  price: number | null
  accruedInterest: number | null
  currentYield: number | null
  nextCouponDate: Date | null
  daysToNextCoupon: number | null
  daysToMaturity: number
} {
  const empty = {
    price: null,
    accruedInterest: null,
    currentYield: null,
    nextCouponDate: null,
    daysToNextCoupon: null,
    daysToMaturity: 0,
  }

  const maturityDate = bond.maturityDate ?? null
  if (!maturityDate) return empty
  const daysToMaturity = Math.max(0, dayDiff(settlement, maturityDate))
  const ytm = bond.targetYtm

  const maturityInFuture =
    stripTime(maturityDate).getTime() > stripTime(settlement).getTime()
  if (ytm == null || !Number.isFinite(ytm) || !maturityInFuture) {
    return { ...empty, daysToMaturity }
  }

  const atMaturity =
    bond.payoutStructure === 'zero_coupon' ||
    bond.payoutStructure === 'cumulative'

  // Zero-coupon / cumulative: a single terminal cashflow (the redemption value)
  // discounted annually. No interim accrual or current yield.
  if (atMaturity) {
    if (!bond.maturityValue || bond.maturityValue <= 0) {
      return { ...empty, daysToMaturity }
    }
    const remaining = toDiscountable(
      remainingSchedule(bond, settlement),
      settlement,
    )
    const price = priceFromYTM({ remaining, ytm, compoundingPerYear: 1 })
    return {
      price,
      accruedInterest: null,
      currentYield: null,
      nextCouponDate: null,
      daysToNextCoupon: null,
      daysToMaturity,
    }
  }

  // Periodic (Fixed OR Variable — indistinguishable here). Discount the
  // remaining cashflows the generator hands us at the coupon frequency, then
  // subtract accrued interest for the clean price. The accrual basis and the
  // current coupon amount both come from the generator, so the engine never
  // reads a coupon rate and cannot tell Fixed from Variable.
  const frequency = bond.couponFrequency
  const faceValue = Number(bond.faceValue)
  const firstCouponDate = bond.firstCouponDate ?? null
  if (
    !frequency ||
    !firstCouponDate ||
    !Number.isFinite(faceValue) ||
    faceValue <= 0
  ) {
    return { ...empty, daysToMaturity }
  }

  const m = FREQUENCY_PER_YEAR[frequency]
  const remaining = toDiscountable(
    remainingSchedule(bond, settlement),
    settlement,
  )
  if (remaining.length === 0) return { ...empty, daysToMaturity }

  const period = currentCouponPeriod(bond, settlement)
  const accrued = period ? accruedFromPeriod({ ...period, settlement }) : 0

  const price = priceFromYTM({
    remaining,
    ytm,
    compoundingPerYear: m,
    accruedInterest: accrued,
  })

  // Current yield = annualised current-period coupon income / price. Derived
  // from the generator's coupon amount (× frequency), matching
  // calculateCurrentYield for a flat-rate bond without reading the rate here.
  const currentYield =
    period && price > 0 ? ((period.couponAmount * m) / price) * 100 : null

  const nc = nextCoupon(bond, settlement)

  return {
    price,
    accruedInterest: period ? accrued : null,
    currentYield,
    nextCouponDate: nc?.date ?? null,
    daysToNextCoupon: nc?.daysTo ?? null,
    daysToMaturity,
  }
}

/**
 * Accrued interest (INR) straight-line across the in-progress coupon period.
 *
 *   accrued = couponAmount × elapsedDays / periodDays   (Actual/Actual)
 *
 * The formula lives in the engine; its inputs (which coupon is accruing and its
 * period bounds) come from the Cashflow Generator, so it is identical for Fixed
 * and Variable and never needs a coupon rate.
 */
export function accruedFromPeriod(params: {
  couponAmount: number
  periodStart: Date
  periodEnd: Date
  settlement: Date
}): number {
  const { couponAmount, periodStart, periodEnd, settlement } = params
  const periodDays = dayDiff(periodStart, periodEnd)
  if (periodDays <= 0) return 0
  const elapsed = Math.min(Math.max(dayDiff(periodStart, settlement), 0), periodDays)
  return couponAmount * (elapsed / periodDays)
}

/**
 * Accrued interest as of settlement, resolving the last coupon date from the
 * generated schedule (or a synthetic prior coupon before the first one).
 * Rate-based; used only by the price→YTM solver below (the public calculator),
 * never by the pricing path.
 */
function accruedAt(params: {
  faceValue: number
  couponRate: number
  couponFrequency: CouponFrequency
  firstCouponDate: Date
  maturityDate: Date
  settlementDate: Date
}): number | null {
  const {
    faceValue,
    couponRate,
    couponFrequency,
    firstCouponDate,
    maturityDate,
    settlementDate,
  } = params
  if (couponRate === 0) return null
  const schedule = generateCouponSchedule(
    firstCouponDate,
    maturityDate,
    couponFrequency,
  )
  const prev = previousCouponDate(schedule, settlementDate)
  const lastCoupon =
    prev ?? addMonths(firstCouponDate, -FREQUENCY_MONTHS[couponFrequency])
  return calculateAccruedInterest({
    faceValue,
    couponRate,
    couponFrequency,
    lastCouponDate: lastCoupon,
    settlementDate,
  })
}

/**
 * Compute Yield to Maturity (annualized, %) FROM a price. Backs the public YTM
 * calculator and round-trip tests — not the pricing path.
 *
 * Solves for y such that PV of future cashflows discounted at y equals
 * (pricePerBond + accruedInterest). Newton-Raphson with bisection fallback.
 *
 * @throws if maturity <= settlement, price/face <= 0, or the solver diverges.
 */
export function calculateYTM(params: {
  faceValue: number
  pricePerBond: number
  couponRate: number
  couponFrequency: CouponFrequency
  settlementDate: Date
  maturityDate: Date
  firstCouponDate?: Date
  /**
   * Zero-coupon bonds only: the actual amount redeemed at maturity (NOT face
   * value). Required when couponRate === 0; ignored otherwise.
   */
  maturityValue?: number
}): number {
  const {
    faceValue,
    pricePerBond,
    couponRate,
    couponFrequency,
    settlementDate,
    maturityDate,
    firstCouponDate,
    maturityValue,
  } = params

  if (pricePerBond <= 0 || faceValue <= 0) {
    throw new Error('Price and face value must be positive.')
  }
  if (stripTime(maturityDate).getTime() <= stripTime(settlementDate).getTime()) {
    throw new Error('Maturity date must be after settlement date.')
  }

  // Zero-coupon shortcut: solved analytically off the stated redemption value.
  if (couponRate === 0) {
    if (maturityValue === undefined) {
      throw new Error(
        'maturityValue is required for zero-coupon YTM. Face value is not the redemption amount.',
      )
    }
    if (maturityValue <= 0) {
      throw new Error('Maturity value must be positive.')
    }
    const t = dayDiff(settlementDate, maturityDate) / 365
    return (Math.pow(maturityValue / pricePerBond, 1 / t) - 1) * 100
  }

  if (!firstCouponDate) {
    throw new Error(
      'firstCouponDate is required when couponRate > 0. Pass the first scheduled coupon date.',
    )
  }

  const m = FREQUENCY_PER_YEAR[couponFrequency]
  const cashflows = toDiscountable(
    remainingSchedule(
      {
        payoutStructure: 'fixed_periodic',
        faceValue,
        couponRate,
        couponFrequency,
        firstCouponDate,
        maturityDate,
      },
      settlementDate,
    ),
    settlementDate,
  )

  const accrued =
    accruedAt({
      faceValue,
      couponRate,
      couponFrequency,
      firstCouponDate,
      maturityDate,
      settlementDate,
    }) ?? 0
  const targetDirtyPrice = pricePerBond + accrued

  // Newton-Raphson with numerical derivative.
  let y = couponRate / 100
  if (!Number.isFinite(y) || y <= 0) y = 0.1
  for (let i = 0; i < 100; i++) {
    const pv = pvAtYield(cashflows, y, m)
    const diff = pv - targetDirtyPrice
    if (Math.abs(diff) < 0.0001) return y * 100
    const dy = 1e-6
    const slope = (pvAtYield(cashflows, y + dy, m) - pv) / dy
    if (!Number.isFinite(slope) || Math.abs(slope) < 1e-12) break
    const next = y - diff / slope
    if (!Number.isFinite(next) || next <= 0 || next > 5) break
    y = next
  }

  // Bisection fallback: PV is monotonically decreasing in y.
  let lo = 0.0001
  let hi = 2.0
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    const pv = pvAtYield(cashflows, mid, m)
    if (Math.abs(pv - targetDirtyPrice) < 0.0001) return mid * 100
    if (pv > targetDirtyPrice) lo = mid
    else hi = mid
    if (hi - lo < 1e-9) return mid * 100
  }

  throw new Error('YTM calculation failed to converge.')
}

/**
 * Compound `faceValue` at `couponRate`, compounding `compoundingFrequency`
 * times a year, from `fromDate` to `toDate`. For cumulative bonds: the stated
 * rate compounds into the redemption amount instead of paying out.
 */
export function calculateCompoundedValue(params: {
  faceValue: number
  couponRate: number
  compoundingFrequency: CouponFrequency
  fromDate: Date
  toDate: Date
}): number {
  const { faceValue, couponRate, compoundingFrequency, fromDate, toDate } =
    params
  if (faceValue <= 0) throw new Error('Face value must be positive.')
  const m = FREQUENCY_PER_YEAR[compoundingFrequency]
  const years = Math.max(0, dayDiff(fromDate, toDate) / 365)
  return faceValue * Math.pow(1 + couponRate / 100 / m, m * years)
}

/**
 * YTM for a cumulative bond FROM a price: the entire return is a single terminal
 * cashflow (the compounded maturity value) discounted from settlement to
 * maturity. Backs round-trip tests, not the pricing path.
 */
export function calculateCumulativeYTM(params: {
  pricePerBond: number
  maturityValue: number
  settlementDate: Date
  maturityDate: Date
}): number {
  const { pricePerBond, maturityValue, settlementDate, maturityDate } = params
  if (pricePerBond <= 0 || maturityValue <= 0) {
    throw new Error('Price and maturity value must be positive.')
  }
  if (
    stripTime(maturityDate).getTime() <= stripTime(settlementDate).getTime()
  ) {
    throw new Error('Maturity date must be after settlement date.')
  }
  const t = dayDiff(settlementDate, maturityDate) / 365
  return (Math.pow(maturityValue / pricePerBond, 1 / t) - 1) * 100
}

/**
 * Current yield (%) = annual coupon income / current price.
 * Returns null for zero-coupon bonds.
 */
export function calculateCurrentYield(params: {
  couponRate: number
  faceValue: number
  pricePerBond: number
}): number | null {
  const { couponRate, faceValue, pricePerBond } = params
  if (pricePerBond <= 0 || faceValue <= 0) {
    throw new Error('Price and face value must be positive.')
  }
  if (couponRate === 0) return null
  return ((couponRate * faceValue) / 100 / pricePerBond) * 100
}

/**
 * Accrued interest per bond (INR), straight-line between coupon dates.
 * Returns null for zero-coupon bonds.
 */
export function calculateAccruedInterest(params: {
  faceValue: number
  couponRate: number
  couponFrequency: CouponFrequency
  lastCouponDate: Date
  settlementDate: Date
}): number | null {
  const { faceValue, couponRate, couponFrequency, lastCouponDate, settlementDate } =
    params
  if (faceValue <= 0) throw new Error('Face value must be positive.')
  if (couponRate === 0) return null
  if (stripTime(settlementDate).getTime() < stripTime(lastCouponDate).getTime()) {
    return 0
  }
  const m = FREQUENCY_PER_YEAR[couponFrequency]
  const periodCoupon = ((couponRate / 100) * faceValue) / m
  const days = dayDiff(lastCouponDate, settlementDate)
  const periodDays = 365 / m
  return periodCoupon * (days / periodDays)
}

/**
 * Days from settlement to the next coupon, plus the date itself and the count of
 * coupons remaining (including the next one). Thin wrapper over the generator's
 * nextCoupon() kept for the public YTM calculator's display.
 *
 * @throws if maturity <= settlement or no future coupons remain.
 */
export function daysToNextCoupon(params: {
  couponFrequency: CouponFrequency
  firstCouponDate: Date
  settlementDate: Date
  maturityDate: Date
}): {
  daysToNext: number
  nextCouponDate: Date
  totalCouponsRemaining: number
} {
  const { couponFrequency, firstCouponDate, settlementDate, maturityDate } =
    params
  if (stripTime(maturityDate).getTime() <= stripTime(settlementDate).getTime()) {
    throw new Error('Maturity date must be after settlement date.')
  }
  const nc = nextCoupon(
    {
      payoutStructure: 'fixed_periodic',
      // faceValue/couponRate only affect amounts, not dates; a nominal 1/1
      // keeps couponAmount > 0 so rows count as coupon-bearing.
      faceValue: 1,
      couponRate: 1,
      couponFrequency,
      firstCouponDate,
      maturityDate,
    },
    settlementDate,
  )
  if (!nc) {
    throw new Error('No future coupons before maturity.')
  }
  return {
    daysToNext: nc.daysTo,
    nextCouponDate: nc.date,
    totalCouponsRemaining: nc.couponsRemaining,
  }
}
