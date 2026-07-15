/**
 * Render-time refresh of time-sensitive bond fields.
 *
 * Price is APPROVAL-driven (see the PriceApprovals collection + the daily
 * /api/cron/price-proposals job): `pricePerBond` holds the last approved price
 * and must NEVER be overwritten by a render — that is the whole point of the
 * approval workflow. So this no longer reprices at render time.
 *
 * It only refreshes `tenureRemainingDays` — a maturity countdown, not a price —
 * so the "X left" display and the tenure sort stay accurate as days pass. Every
 * price/yield field (`pricePerBond`, `ytmComputed`, `currentYieldComputed`,
 * `accruedInterestComputed`, next-coupon fields) is served exactly as approved
 * and stored. The shared Pricing Engine (`bondPriceAt`) is still the single
 * pricing path — now exercised by the daily job, the admin preview, and future
 * APIs, not by render.
 */

import { dayDiff, getSettlementDate } from './cashflow-generator'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBond = Record<string, any>

const toDate = (v: unknown): Date | null => {
  if (!v) return null
  const d = v instanceof Date ? v : new Date(v as string)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Return a shallow-copied bond with `tenureRemainingDays` recomputed against
 * today's T+2 settlement. Everything else — including the approved price — is
 * left exactly as stored.
 */
export const refreshBondMath = <T extends AnyBond>(bond: T): T => {
  if (!bond || typeof bond !== 'object') return bond
  const maturityDate = toDate(bond.maturityDate)
  if (!maturityDate) return bond
  const days = Math.max(0, dayDiff(getSettlementDate(), maturityDate))
  return { ...bond, tenureRemainingDays: days }
}

/** Vectorised form for query results. */
export const refreshBondsList = <T extends AnyBond>(bonds: T[]): T[] =>
  bonds.map(refreshBondMath)
