/**
 * Bond math utilities for fixed-income securities (Indian NCDs in particular).
 *
 * Day count basis is Actual/365 throughout. Coupon dates are advanced by whole
 * calendar months (1/3/6/12) so day-of-month is preserved end-of-month carry.
 *
 * All functions are pure: no I/O, no mutation of inputs.
 */

export type CouponFrequency =
  | 'monthly'
  | 'quarterly'
  | 'semi_annual'
  | 'annual'

const FREQUENCY_PER_YEAR: Record<CouponFrequency, number> = {
  monthly: 12,
  quarterly: 4,
  semi_annual: 2,
  annual: 1,
}

const FREQUENCY_MONTHS: Record<CouponFrequency, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  annual: 12,
}

const MS_PER_DAY = 86_400_000

const dayDiff = (from: Date, to: Date): number =>
  Math.round((stripTime(to).getTime() - stripTime(from).getTime()) / MS_PER_DAY)

const stripTime = (d: Date): Date => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

const addMonths = (d: Date, months: number): Date => {
  const out = new Date(d)
  const day = out.getDate()
  out.setDate(1)
  out.setMonth(out.getMonth() + months)
  const lastDayOfTargetMonth = new Date(
    out.getFullYear(),
    out.getMonth() + 1,
    0,
  ).getDate()
  out.setDate(Math.min(day, lastDayOfTargetMonth))
  return out
}

const addDays = (d: Date, days: number): Date => {
  const out = new Date(d)
  out.setDate(out.getDate() + days)
  return out
}

/**
 * Generate the full coupon-date schedule from firstCouponDate to maturityDate,
 * stepping by frequencyMonths(frequency) at each row.
 */
const generateCouponSchedule = (
  firstCouponDate: Date,
  maturityDate: Date,
  frequency: CouponFrequency,
): Date[] => {
  const step = FREQUENCY_MONTHS[frequency]
  const dates: Date[] = []
  let cur = stripTime(firstCouponDate)
  const end = stripTime(maturityDate)
  // Allow a 3-day tolerance at the tail in case maturity drifts from the
  // accreted schedule due to month-length irregularities.
  const endTolerance = end.getTime() + 3 * MS_PER_DAY
  while (cur.getTime() <= endTolerance) {
    dates.push(new Date(cur))
    cur = addMonths(cur, step)
  }
  // Force-snap the final coupon to maturityDate when within tolerance, so
  // redemption flows on the actual maturity.
  if (dates.length > 0) {
    const last = dates[dates.length - 1]!
    if (Math.abs(last.getTime() - end.getTime()) <= 3 * MS_PER_DAY) {
      dates[dates.length - 1] = new Date(end)
    } else if (last.getTime() > end.getTime()) {
      dates[dates.length - 1] = new Date(end)
    }
  }
  return dates
}

const previousCouponDate = (
  scheduleAll: Date[],
  settlementDate: Date,
): Date | null => {
  const settled = stripTime(settlementDate).getTime()
  let prev: Date | null = null
  for (const d of scheduleAll) {
    if (d.getTime() <= settled) prev = d
    else break
  }
  return prev
}

type Cashflow = {
  /** Total cash on this date (coupon, plus redemption if maturity row). */
  amount: number
  /** Days from settlement to the cashflow date (Actual/365 numerator). */
  days: number
}

const buildCashflows = ({
  faceValue,
  couponRate,
  couponFrequency,
  settlementDate,
  maturityDate,
  firstCouponDate,
}: {
  faceValue: number
  couponRate: number
  couponFrequency: CouponFrequency
  settlementDate: Date
  maturityDate: Date
  firstCouponDate: Date
}): Cashflow[] => {
  const m = FREQUENCY_PER_YEAR[couponFrequency]
  const periodCoupon = ((couponRate / 100) * faceValue) / m

  const schedule = generateCouponSchedule(
    firstCouponDate,
    maturityDate,
    couponFrequency,
  )
  const settled = stripTime(settlementDate).getTime()

  const future = schedule.filter((d) => d.getTime() > settled)
  if (future.length === 0) {
    // All coupons in the past; only the redemption remains (degenerate case).
    return [{ amount: faceValue, days: dayDiff(settlementDate, maturityDate) }]
  }

  const cashflows: Cashflow[] = future.map((d) => ({
    amount: periodCoupon,
    days: dayDiff(settlementDate, d),
  }))

  // Redemption: coincident with the last coupon when maturity falls on it
  // (within tolerance), otherwise a separate cashflow at maturityDate.
  const lastCoupon = future[future.length - 1]!
  const maturityMs = stripTime(maturityDate).getTime()
  const lastMs = stripTime(lastCoupon).getTime()
  if (Math.abs(maturityMs - lastMs) <= 3 * MS_PER_DAY) {
    cashflows[cashflows.length - 1]!.amount += faceValue
  } else if (maturityMs > lastMs) {
    cashflows.push({
      amount: faceValue,
      days: dayDiff(settlementDate, maturityDate),
    })
  }
  return cashflows
}

const pvAtYield = (
  cashflows: Cashflow[],
  yieldDecimal: number,
  m: number,
): number =>
  cashflows.reduce((sum, cf) => {
    const t = cf.days / 365
    return sum + cf.amount / Math.pow(1 + yieldDecimal / m, m * t)
  }, 0)

/**
 * Compute Yield to Maturity (annualized, as a percentage).
 *
 * Solves for y such that the present value of all future cashflows discounted
 * at y equals (pricePerBond + accruedInterest). Newton-Raphson with numerical
 * derivative; bisection fallback if it diverges.
 *
 * @throws if maturityDate <= settlementDate, if price or face value <= 0, or
 *         if numeric solver fails to converge.
 *
 * @example
 *   calculateYTM({
 *     faceValue: 1000,
 *     pricePerBond: 1021,
 *     couponRate: 9.25,
 *     couponFrequency: 'annual',
 *     settlementDate: new Date('2024-10-15'),
 *     maturityDate: new Date('2032-10-15'),
 *     firstCouponDate: new Date('2025-10-15'),
 *   }) // ≈ 8.87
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
   * Zero-coupon bonds only: the actual amount redeemed at maturity. A
   * zero-coupon bond's payout is NOT face value -- it's a separately stated
   * maturity/redemption value (typically above face value, reflecting the
   * accreted discount). Required when couponRate === 0; ignored otherwise.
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

  // Zero-coupon shortcut: solved analytically. The redemption amount is the
  // stated maturity value, NOT face value -- a zero-coupon bond priced above
  // face value would otherwise show a negative YTM even when the real
  // redemption amount makes it strongly positive. No silent fallback to
  // faceValue: better to surface "can't compute" than a wrong number.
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
  const cashflows = buildCashflows({
    faceValue,
    couponRate,
    couponFrequency,
    settlementDate,
    maturityDate,
    firstCouponDate,
  })

  const accrued =
    calculateAccruedInterestInternal({
      faceValue,
      couponRate,
      couponFrequency,
      settlementDate,
      firstCouponDate,
      maturityDate,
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
 * times a year, from `fromDate` to `toDate`.
 *
 * For cumulative (interest-at-maturity) bonds: the coupon rate is stated but
 * never paid out periodically -- it compounds into the redemption amount
 * instead. Call with (issueDate, maturityDate) for the stated maturity/
 * redemption value, or (issueDate, settlementDate) for the accreted value as
 * of a given date.
 *
 * @example
 *   calculateCompoundedValue({
 *     faceValue: 1000, couponRate: 9, compoundingFrequency: 'annual',
 *     fromDate: new Date('2024-01-01'), toDate: new Date('2032-01-01'),
 *   }) // ≈ 1992.56 (8 years at 9% annual compounding)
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
 * YTM for a cumulative bond: the entire return is a single terminal cashflow
 * (the compounded maturity/redemption value) discounted from settlement to
 * maturity. Same analytic form as the zero-coupon shortcut in calculateYTM,
 * parameterized by the compounded maturity value instead of face value.
 *
 * @example
 *   calculateCumulativeYTM({
 *     pricePerBond: 1000, maturityValue: 1992.56,
 *     settlementDate: new Date('2024-01-03'), maturityDate: new Date('2032-01-01'),
 *   }) // ≈ 8.98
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
 *
 * @example
 *   calculateCurrentYield({ couponRate: 9.25, faceValue: 1000, pricePerBond: 1021 })
 *   // ≈ 9.06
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

const calculateAccruedInterestInternal = ({
  faceValue,
  couponRate,
  couponFrequency,
  settlementDate,
  firstCouponDate,
  maturityDate,
}: {
  faceValue: number
  couponRate: number
  couponFrequency: CouponFrequency
  settlementDate: Date
  firstCouponDate: Date
  maturityDate: Date
}): number | null => {
  if (couponRate === 0) return null
  const m = FREQUENCY_PER_YEAR[couponFrequency]
  const periodCoupon = ((couponRate / 100) * faceValue) / m
  const schedule = generateCouponSchedule(
    firstCouponDate,
    maturityDate,
    couponFrequency,
  )
  const last = previousCouponDate(schedule, settlementDate)
  // Before the first coupon: accrual measured from one period before first.
  const lastCoupon = last ?? addMonths(firstCouponDate, -FREQUENCY_MONTHS[couponFrequency])
  const days = dayDiff(lastCoupon, settlementDate)
  const periodDays = 365 / m
  return periodCoupon * (days / periodDays)
}

/**
 * Accrued interest per bond (INR), straight-line between coupon dates.
 * Returns null for zero-coupon bonds.
 *
 * @example
 *   calculateAccruedInterest({
 *     faceValue: 1000,
 *     couponRate: 9.25,
 *     couponFrequency: 'annual',
 *     lastCouponDate: new Date('2025-10-15'),
 *     settlementDate: new Date('2026-06-15'),
 *   }) // ≈ 61.55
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
 * Days from settlement to the next coupon, plus the date itself and the count
 * of coupons remaining (including the next one).
 *
 * @example
 *   daysToNextCoupon({
 *     couponFrequency: 'annual',
 *     firstCouponDate: new Date('2025-10-15'),
 *     settlementDate: new Date('2026-06-15'),
 *     maturityDate: new Date('2032-10-15'),
 *   }) // { daysToNext: 122, nextCouponDate: 2026-10-15, totalCouponsRemaining: 7 }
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
  const schedule = generateCouponSchedule(
    firstCouponDate,
    maturityDate,
    couponFrequency,
  )
  const settled = stripTime(settlementDate).getTime()
  const future = schedule.filter((d) => d.getTime() > settled)
  if (future.length === 0) {
    throw new Error('No future coupons before maturity.')
  }
  const next = future[0]!
  return {
    daysToNext: dayDiff(settlementDate, next),
    nextCouponDate: next,
    totalCouponsRemaining: future.length,
  }
}

/**
 * Settle a date by adding N calendar days. Exported for callers that need to
 * derive a default settlement date (typically T+2 for Indian NCDs).
 */
export const settlementFromToday = (offsetDays = 2): Date =>
  addDays(new Date(), offsetDays)

/**
 * One-shot snapshot of every time-sensitive bond metric, computed as of the
 * given settlement date. Use for daily-fresh public rendering — call with
 * today's T+2 to get values that reflect the time decay since the last DB
 * save without writing to the DB.
 *
 * Returns null fields where the inputs are insufficient (e.g. missing
 * firstCouponDate on a coupon-bearing bond).
 *
 * @example
 *   bondSnapshotAt({
 *     faceValue: 1000, pricePerBond: 1021,
 *     couponRate: 9.25, couponFrequency: 'annual',
 *     maturityDate: new Date('2032-10-15'),
 *     firstCouponDate: new Date('2025-10-15'),
 *   }, settlementFromToday())
 */
export function bondSnapshotAt(
  params: {
    faceValue: number
    pricePerBond: number
    couponRate: number
    couponFrequency: CouponFrequency
    maturityDate: Date
    firstCouponDate?: Date
    /** Zero-coupon / cumulative bonds only -- the stated redemption value. */
    maturityValue?: number
    /**
     * When 'zero_coupon' or 'cumulative', the entire return is a single
     * terminal cashflow (maturityValue). YTM is computed from price vs. that
     * value and there is no current yield or accrued (interim) interest. Any
     * other value (or omitted) => periodic coupon bond.
     */
    payoutStructure?: string
  },
  settlementDate: Date,
): {
  ytm: number | null
  currentYield: number | null
  accruedInterest: number | null
  daysToMaturity: number
} {
  const {
    faceValue,
    pricePerBond,
    couponRate,
    couponFrequency,
    maturityDate,
    firstCouponDate,
    maturityValue,
    payoutStructure,
  } = params

  const daysToMaturity = Math.max(0, dayDiff(settlementDate, maturityDate))
  const paysAtMaturity =
    payoutStructure === 'zero_coupon' || payoutStructure === 'cumulative'
  const maturityInFuture =
    !!maturityDate &&
    stripTime(maturityDate).getTime() > stripTime(settlementDate).getTime()

  // Zero-coupon / cumulative: single terminal cashflow, YTM from redemption
  // value, no interim yield/accrual.
  if (paysAtMaturity) {
    let ytm: number | null = null
    try {
      if (
        pricePerBond > 0 &&
        typeof maturityValue === 'number' &&
        maturityValue > 0 &&
        maturityInFuture
      ) {
        ytm = calculateCumulativeYTM({
          pricePerBond,
          maturityValue,
          settlementDate,
          maturityDate,
        })
      }
    } catch {
      ytm = null
    }
    return { ytm, currentYield: null, accruedInterest: null, daysToMaturity }
  }

  let ytm: number | null = null
  try {
    if (faceValue > 0 && pricePerBond > 0 && maturityInFuture) {
      ytm = calculateYTM({
        faceValue,
        pricePerBond,
        couponRate,
        couponFrequency,
        settlementDate,
        maturityDate,
        firstCouponDate,
        maturityValue,
      })
    }
  } catch {
    ytm = null
  }

  let currentYield: number | null = null
  try {
    currentYield = calculateCurrentYield({
      couponRate,
      faceValue,
      pricePerBond,
    })
  } catch {
    currentYield = null
  }

  let accruedInterest: number | null = null
  try {
    if (couponRate > 0 && firstCouponDate) {
      const schedule = generateCouponSchedule(
        firstCouponDate,
        maturityDate,
        couponFrequency,
      )
      const prev = previousCouponDate(schedule, settlementDate)
      // If settlement is before the first coupon, accrual is measured from
      // one period before firstCoupon (synthetic prior coupon).
      const lastCoupon = prev ?? addMonths(
        firstCouponDate,
        -FREQUENCY_MONTHS[couponFrequency],
      )
      accruedInterest = calculateAccruedInterest({
        faceValue,
        couponRate,
        couponFrequency,
        lastCouponDate: lastCoupon,
        settlementDate,
      })
    }
  } catch {
    accruedInterest = null
  }

  return { ytm, currentYield, accruedInterest, daysToMaturity }
}
