import { dayDiff } from './cashflow-generator'

/**
 * Absolute + percentage move between the previously published price and the
 * newly computed one. Pure — used by the daily price-refresh job and its
 * informational email. Returns nulls when there is no comparable previous price
 * (e.g. a bond priced for the first time).
 */
export type PriceDelta = {
  absDiff: number | null
  pctDiff: number | null
}

export const priceDelta = (
  previous: number | null | undefined,
  next: number,
): PriceDelta => {
  if (previous == null || !Number.isFinite(previous)) {
    return { absDiff: null, pctDiff: null }
  }
  const absDiff = next - previous
  const pctDiff = previous !== 0 ? (absDiff / previous) * 100 : null
  return { absDiff, pctDiff }
}

const round2 = (n: number) => Number(n.toFixed(2))

export type WriteMode = 'full' | 'time-only' | 'skip'

/**
 * Decide how much of a bond's computed fields the daily job must write, so the
 * "unchanged price" optimization only skips PRICE-driven fields and never lets
 * TIME-driven ones (accrued interest, coupon countdown) go stale:
 *
 *  - 'full'      → price moved: write price-driven + time-driven fields.
 *  - 'time-only' → price unchanged but a time-driven field moved: write only
 *                  those, leaving the price row untouched.
 *  - 'skip'      → nothing changed (e.g. a same-day re-run, or a bond with no
 *                  time-driven fields whose price rounds the same): no write,
 *                  no revalidation.
 *
 * `newAccrued` / `newDaysToNextCoupon` are null for structures without a
 * running coupon (zero-coupon / cumulative), so those correctly resolve to
 * 'skip' when the price is unchanged.
 */
export const priceWriteMode = (params: {
  previousPrice: number | null
  newPrice: number
  storedAccrued: number | null
  newAccrued: number | null
  storedDaysToNextCoupon: number | null
  newDaysToNextCoupon: number | null
}): WriteMode => {
  const priceChanged =
    params.previousPrice === null ||
    round2(params.previousPrice) !== round2(params.newPrice)
  if (priceChanged) return 'full'
  const timeChanged =
    (params.storedAccrued ?? null) !== (params.newAccrued ?? null) ||
    (params.storedDaysToNextCoupon ?? null) !==
      (params.newDaysToNextCoupon ?? null)
  return timeChanged ? 'time-only' : 'skip'
}

/**
 * Explain why the Pricing Engine produced no price for a bond, for the daily
 * email's skipped list. Field inspection only — no pricing logic and no
 * branching on payout structure.
 */
export const skipReason = (
  bond: { targetYtm?: unknown; maturityDate?: unknown },
  settlement: Date,
): string => {
  if (!Number.isFinite(Number(bond.targetYtm))) return 'Missing Target YTM'
  if (!bond.maturityDate) return 'Missing maturity date'
  const maturity = new Date(bond.maturityDate as string | Date)
  if (Number.isNaN(maturity.getTime())) return 'Invalid maturity date'
  if (dayDiff(settlement, maturity) <= 0) return 'Matured'
  return 'Insufficient inputs to price'
}
