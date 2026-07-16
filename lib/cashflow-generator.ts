/**
 * Cashflow Generator — the single source of truth for a bond's cashflows.
 *
 * Given the bond's static terms plus a settlement date, this module produces,
 * IN MEMORY, the full coupon schedule (each row carrying its record date), the
 * redemption cashflow (folded onto the maturity row), and the REMAINING future
 * cashflows as of settlement. Nothing here is ever persisted — schedules go
 * stale as time passes, so every consumer (Pricing Engine, admin preview,
 * render refresh, future scheduled jobs / APIs / frontend) regenerates on
 * demand from this one place.
 *
 * This is the ONLY module that is aware of payout structure. Fixed Periodic is
 * implemented now; Variable Periodic (next phase) is a change HERE ONLY — the
 * Pricing Engine never inspects structure, it just discounts whatever future
 * cashflows this generator hands it.
 *
 * Day count basis is Actual/365 throughout. Coupon dates advance by whole
 * calendar months (1/3/6/12) preserving day-of-month with end-of-month carry.
 * All functions are pure: no I/O, no mutation of inputs.
 */

export type CouponFrequency =
  | 'monthly'
  | 'quarterly'
  | 'semi_annual'
  | 'annual'

export const FREQUENCY_PER_YEAR: Record<CouponFrequency, number> = {
  monthly: 12,
  quarterly: 4,
  semi_annual: 2,
  annual: 1,
}

export const FREQUENCY_MONTHS: Record<CouponFrequency, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  annual: 12,
}

const MS_PER_DAY = 86_400_000

export const stripTime = (d: Date): Date => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export const dayDiff = (from: Date, to: Date): number =>
  Math.round((stripTime(to).getTime() - stripTime(from).getTime()) / MS_PER_DAY)

export const addMonths = (d: Date, months: number): Date => {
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

export const addDays = (d: Date, days: number): Date => {
  const out = new Date(d)
  out.setDate(out.getDate() + days)
  return out
}

/**
 * The ONE way any caller obtains a pricing settlement date. Settlement =
 * today + T+2 calendar days (Indian NCD convention). No caller computes T+2
 * independently, so the whole platform stays internally consistent.
 */
export const getSettlementDate = (offsetDays = 2): Date =>
  addDays(new Date(), offsetDays)

/**
 * Full coupon-date schedule from firstCouponDate to maturityDate, stepping by
 * frequencyMonths at each row. The final date is snapped to maturityDate so
 * redemption flows on the actual maturity.
 */
export const generateCouponSchedule = (
  firstCouponDate: Date,
  maturityDate: Date,
  frequency: CouponFrequency,
): Date[] => {
  const step = FREQUENCY_MONTHS[frequency]
  const dates: Date[] = []
  let cur = stripTime(firstCouponDate)
  const end = stripTime(maturityDate)
  // 3-day tolerance at the tail in case maturity drifts from the accreted
  // schedule due to month-length irregularities.
  const endTolerance = end.getTime() + 3 * MS_PER_DAY
  while (cur.getTime() <= endTolerance) {
    dates.push(new Date(cur))
    cur = addMonths(cur, step)
  }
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

/** The latest scheduled coupon on or before settlement (null if none yet). */
export const previousCouponDate = (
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

/** One cashflow row on the bond's timeline. */
export type ScheduledCashflow = {
  /** Interest payment date (or maturity/redemption date). */
  date: Date
  /** Record date = payment date − recordDateOffsetDays. Null for at-maturity. */
  recordDate: Date | null
  /** Annual coupon rate (%) applicable to THIS coupon's accrual period. For a
   *  Variable Periodic bond this steps per period; 0 on pure redemption /
   *  at-maturity rows. Exposed here so consumers never re-derive it. */
  couponRate: number
  /** Periodic coupon paid on this date (0 for a pure redemption row). */
  couponAmount: number
  /** Redemption / principal paid on this date (0 except the maturity row). */
  redemptionAmount: number
  /** couponAmount + redemptionAmount. */
  amount: number
  /** True when date <= the settlement the row was computed against. */
  isPast: boolean
}

/** One row of a Variable Periodic bond's effective-date → coupon-rate schedule.
 *  Loose types so the Payload doc (ISO strings) can pass straight through. */
export type CouponRateScheduleRow = {
  effectiveFrom?: string | Date | null
  couponRate?: number | null
}

/** The static terms the generator needs. Loose types so the Payload doc and
 *  the admin form can both pass their raw values in. */
export type BondCashflowInput = {
  payoutStructure?: string | null
  faceValue?: number | null
  couponRate?: number | null
  couponFrequency?: CouponFrequency | null
  firstCouponDate?: Date | null
  maturityDate?: Date | null
  recordDateOffsetDays?: number | null
  /** Zero-coupon / cumulative only: the stated redemption value at maturity. */
  maturityValue?: number | null
  /** Variable Periodic only: effective-date → coupon-rate steps. The rate for a
   *  coupon is the one in effect at that coupon's accrual-period START. */
  couponRateSchedule?: CouponRateScheduleRow[] | null
}

const isAtMaturity = (structure?: string | null): boolean =>
  structure === 'zero_coupon' || structure === 'cumulative'

type NormalizedRate = { effectiveFrom: Date; couponRate: number }

/** Clean + ascending-sort the effective-date rate schedule. */
const normalizeRateSchedule = (
  raw: CouponRateScheduleRow[] | null | undefined,
): NormalizedRate[] => {
  if (!Array.isArray(raw)) return []
  return raw
    .map((r) => {
      const rate = Number(r?.couponRate)
      const eff =
        r?.effectiveFrom instanceof Date
          ? r.effectiveFrom
          : r?.effectiveFrom
            ? new Date(r.effectiveFrom)
            : null
      return eff && !Number.isNaN(eff.getTime()) && Number.isFinite(rate)
        ? { effectiveFrom: stripTime(eff), couponRate: rate }
        : null
    })
    .filter((r): r is NormalizedRate => r !== null)
    .sort((a, b) => a.effectiveFrom.getTime() - b.effectiveFrom.getTime())
}

/** The coupon rate in effect at `periodStart` — the greatest effectiveFrom on
 *  or before it, falling back to the earliest entry for very first periods. */
const rateAtPeriodStart = (
  schedule: NormalizedRate[],
  periodStart: Date,
): number => {
  const t = stripTime(periodStart).getTime()
  let chosen = schedule[0]!.couponRate
  for (const row of schedule) {
    if (row.effectiveFrom.getTime() <= t) chosen = row.couponRate
    else break
  }
  return chosen
}

/**
 * The full cashflow schedule for the bond, structure-aware. `isPast` on every
 * row is false here (no settlement applied); use remainingSchedule() to filter
 * against a settlement date.
 *
 * - Zero-coupon / cumulative: a single terminal redemption cashflow at maturity
 *   (amount = maturityValue). No periodic coupons, no record dates.
 * - Fixed periodic: one row per coupon date, each with its record date, with
 *   redemption folded onto the maturity row.
 */
export function generateSchedule(bond: BondCashflowInput): ScheduledCashflow[] {
  const maturityDate = bond.maturityDate ? stripTime(bond.maturityDate) : null
  if (!maturityDate) return []

  if (isAtMaturity(bond.payoutStructure)) {
    const redemption = Number(bond.maturityValue ?? 0)
    return [
      {
        date: maturityDate,
        recordDate: null,
        couponRate: 0,
        couponAmount: 0,
        redemptionAmount: redemption,
        amount: redemption,
        isPast: false,
      },
    ]
  }

  // Periodic (fixed OR variable). Variable only changes how couponAmount per
  // row is derived — the rate in effect at each coupon's accrual-period start —
  // so the Pricing Engine downstream can't tell the two apart.
  const faceValue = Number(bond.faceValue)
  const frequency = bond.couponFrequency
  const firstCouponDate = bond.firstCouponDate
    ? stripTime(bond.firstCouponDate)
    : null
  if (
    !Number.isFinite(faceValue) ||
    faceValue <= 0 ||
    !frequency ||
    !firstCouponDate
  ) {
    return []
  }

  const isVariable = bond.payoutStructure === 'variable_periodic'
  const rateSchedule = isVariable
    ? normalizeRateSchedule(bond.couponRateSchedule)
    : null
  const flatRate = Number(bond.couponRate)
  if (isVariable) {
    if (!rateSchedule || rateSchedule.length === 0) return []
  } else if (!Number.isFinite(flatRate)) {
    return []
  }

  const m = FREQUENCY_PER_YEAR[frequency]
  const monthsPerPeriod = FREQUENCY_MONTHS[frequency]
  const offset = Math.max(0, Number(bond.recordDateOffsetDays ?? 0))

  const rateFor = (periodStart: Date): number =>
    isVariable ? rateAtPeriodStart(rateSchedule!, periodStart) : flatRate

  const dates = generateCouponSchedule(firstCouponDate, maturityDate, frequency)
  const rows: ScheduledCashflow[] = dates.map((d, i) => {
    // Accrual period for this coupon starts at the previous coupon date (or a
    // synthetic one period before the first coupon).
    const periodStart =
      i === 0 ? addMonths(firstCouponDate, -monthsPerPeriod) : dates[i - 1]!
    const rate = rateFor(periodStart)
    const couponAmount = ((rate / 100) * faceValue) / m
    return {
      date: d,
      recordDate: addDays(d, -offset),
      couponRate: rate,
      couponAmount,
      redemptionAmount: 0,
      amount: couponAmount,
      isPast: false,
    }
  })

  if (rows.length === 0) {
    // No coupon dates at all — redemption still flows at maturity.
    return [
      {
        date: maturityDate,
        recordDate: addDays(maturityDate, -offset),
        couponRate: 0,
        couponAmount: 0,
        redemptionAmount: faceValue,
        amount: faceValue,
        isPast: false,
      },
    ]
  }

  // Fold redemption onto the maturity row (coincident with the last coupon
  // within tolerance), else append a separate redemption row at maturity.
  const lastRow = rows[rows.length - 1]!
  const maturityMs = maturityDate.getTime()
  const lastMs = stripTime(lastRow.date).getTime()
  if (Math.abs(maturityMs - lastMs) <= 3 * MS_PER_DAY) {
    lastRow.redemptionAmount = faceValue
    lastRow.amount = lastRow.couponAmount + faceValue
  } else if (maturityMs > lastMs) {
    rows.push({
      date: maturityDate,
      recordDate: addDays(maturityDate, -offset),
      couponRate: 0,
      couponAmount: 0,
      redemptionAmount: faceValue,
      amount: faceValue,
      isPast: false,
    })
  }

  return rows
}

/**
 * Remaining future cashflows as of settlement: every row strictly after the
 * settlement date, with elapsed rows removed (never redistributed). This is the
 * list the Pricing Engine discounts.
 */
export function remainingSchedule(
  bond: BondCashflowInput,
  settlement: Date,
): ScheduledCashflow[] {
  const settled = stripTime(settlement).getTime()
  return generateSchedule(bond)
    .map((r) => ({ ...r, isPast: stripTime(r.date).getTime() <= settled }))
    .filter((r) => !r.isPast)
}

/**
 * Project schedule rows into the minimal shape the discounting primitive needs:
 * the cash amount and the day-count from settlement to the cashflow date.
 */
export function toDiscountable(
  rows: ScheduledCashflow[],
  settlement: Date,
): { amount: number; days: number }[] {
  return rows.map((r) => ({
    amount: r.amount,
    days: dayDiff(settlement, r.date),
  }))
}

/**
 * The next coupon-bearing cashflow after settlement, with days-to and the count
 * of coupon-bearing rows remaining. Null when no coupons remain (e.g. an
 * at-maturity structure, or all coupons elapsed).
 */
export function nextCoupon(
  bond: BondCashflowInput,
  settlement: Date,
): { date: Date; daysTo: number; couponsRemaining: number } | null {
  const coupons = remainingSchedule(bond, settlement).filter(
    (r) => r.couponAmount > 0,
  )
  if (coupons.length === 0) return null
  const next = coupons[0]!
  return {
    date: next.date,
    daysTo: dayDiff(settlement, next.date),
    couponsRemaining: coupons.length,
  }
}

/** Presentation summary of the remaining schedule. Pure aggregation over the
 *  generator's rows (counts / sums / first / last) — no financial math. */
export type CashflowSummary = {
  remainingCouponPayments: number
  nextInterestPaymentDate: Date | null
  nextRecordDate: Date | null
  finalRedemptionDate: Date | null
  remainingPrincipal: number
  totalRemainingCashflows: number
}

/**
 * Aggregate the remaining schedule into the figures a summary card shows. Every
 * value is a count/sum/first/last over `remainingSchedule` rows — the frontend
 * consumes this instead of computing anything itself.
 */
export function cashflowSummary(
  bond: BondCashflowInput,
  settlement: Date,
): CashflowSummary {
  const remaining = remainingSchedule(bond, settlement)
  const coupons = remaining.filter((r) => r.couponAmount > 0)
  const next = coupons[0] ?? null
  const redemptionRow =
    [...remaining].reverse().find((r) => r.redemptionAmount > 0) ?? null
  return {
    remainingCouponPayments: coupons.length,
    nextInterestPaymentDate: next?.date ?? null,
    nextRecordDate: next?.recordDate ?? null,
    finalRedemptionDate: redemptionRow?.date ?? null,
    remainingPrincipal: remaining.reduce((s, r) => s + r.redemptionAmount, 0),
    totalRemainingCashflows: remaining.reduce((s, r) => s + r.amount, 0),
  }
}

/**
 * The in-progress coupon period as of settlement: the coupon amount that is
 * currently accruing (the next coupon after settlement) together with its
 * accrual-period bounds. This is the accrual BASIS the Pricing Engine needs —
 * pure schedule fact, derived identically for Fixed and Variable, so the engine
 * never has to read a coupon rate. Null when no coupon is accruing (an
 * at-maturity structure, or all coupons elapsed).
 */
export function currentCouponPeriod(
  bond: BondCashflowInput,
  settlement: Date,
): { couponAmount: number; periodStart: Date; periodEnd: Date } | null {
  const frequency = bond.couponFrequency
  const firstCouponDate = bond.firstCouponDate
    ? stripTime(bond.firstCouponDate)
    : null
  if (!frequency || !firstCouponDate) return null

  const coupons = generateSchedule(bond).filter((r) => r.couponAmount > 0)
  if (coupons.length === 0) return null

  const settled = stripTime(settlement).getTime()
  const idx = coupons.findIndex((r) => stripTime(r.date).getTime() > settled)
  if (idx === -1) return null

  const periodEnd = coupons[idx]!.date
  // Actual previous coupon date, or a synthetic one period before the first —
  // handles a snapped/stub final period correctly.
  const periodStart =
    idx === 0
      ? addMonths(firstCouponDate, -FREQUENCY_MONTHS[frequency])
      : coupons[idx - 1]!.date
  return { couponAmount: coupons[idx]!.couponAmount, periodStart, periodEnd }
}
