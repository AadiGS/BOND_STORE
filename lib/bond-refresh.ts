/**
 * Render-time refresh of time-sensitive bond fields.
 *
 * The Bonds collection stores `ytmComputed`, `currentYieldComputed`,
 * `accruedInterestComputed`, and `tenureRemainingDays` on every save via
 * the `beforeValidate` hook. Those values are correct AS OF the save event,
 * but they drift as days pass — YTM and accrued interest both depend on
 * the gap between today and maturity. After 30 days of no edits, a
 * stored YTM can be wrong by 1–2 bps on a long-dated bond and rather more
 * on a short-dated one.
 *
 * Rather than schedule a daily DB write across every active bond, we
 * recompute these fields per request inside `queryBonds` / `getBondBySlug`
 * using today's T+2 as settlement. The compute is a pure function over
 * data we already have in memory, so it costs microseconds per bond.
 *
 * The stored DB values remain as the editor's "last save" reference and
 * keep working for sort columns (`sort: '-ytmComputed'`) — sort precision
 * is fine because price moves dominate over time decay.
 */

import {
  type CouponFrequency,
  bondSnapshotAt,
  settlementFromToday,
} from './bond-math'
import { logger } from './logger'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBond = Record<string, any>

const VALID_FREQUENCIES: ReadonlySet<CouponFrequency> = new Set([
  'monthly',
  'quarterly',
  'semi_annual',
  'annual',
])

const toDate = (v: unknown): Date | null => {
  if (!v) return null
  const d = v instanceof Date ? v : new Date(v as string)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Return a shallow-copied bond with the four time-sensitive numeric fields
 * recomputed against today. If recomputation fails for any reason (missing
 * inputs, math throws), the stored value is preserved — never null out a
 * field that the editor already saved.
 */
export const refreshBondMath = <T extends AnyBond>(bond: T): T => {
  if (!bond || typeof bond !== 'object') return bond

  const faceValue = Number(bond.faceValue)
  const pricePerBond = Number(bond.pricePerBond)
  const couponRate = Number(bond.couponRate ?? 0)
  const rawMaturityValue = Number(bond.maturityValue)
  const maturityValue = Number.isFinite(rawMaturityValue) ? rawMaturityValue : undefined
  const rawFreq = bond.payoutFrequency
  const couponFrequency =
    typeof rawFreq === 'string' && VALID_FREQUENCIES.has(rawFreq as CouponFrequency)
      ? (rawFreq as CouponFrequency)
      : 'annual'
  const maturityDate = toDate(bond.maturityDate)
  const firstCouponDate = toDate(bond.firstCouponDate) ?? undefined
  const settlement = settlementFromToday(2)

  // Insufficient inputs — keep stored values verbatim.
  if (
    !Number.isFinite(faceValue) ||
    faceValue <= 0 ||
    !Number.isFinite(pricePerBond) ||
    pricePerBond <= 0 ||
    !maturityDate
  ) {
    return bond
  }

  // Bond already matured — leave stored snapshot, just clamp tenure.
  if (maturityDate.getTime() <= settlement.getTime()) {
    return { ...bond, tenureRemainingDays: 0 }
  }

  try {
    const snap = bondSnapshotAt(
      {
        faceValue,
        pricePerBond,
        couponRate,
        couponFrequency,
        maturityDate,
        firstCouponDate,
        maturityValue,
        payoutStructure:
          typeof bond.payoutStructure === 'string'
            ? bond.payoutStructure
            : undefined,
      },
      settlement,
    )
    return {
      ...bond,
      // Round to 4 decimals to match the precision saved by the collection's
      // beforeValidate hook. Avoids spurious churn between stored and live.
      ytmComputed: snap.ytm !== null ? Number(snap.ytm.toFixed(4)) : bond.ytmComputed,
      currentYieldComputed:
        snap.currentYield !== null
          ? Number(snap.currentYield.toFixed(4))
          : bond.currentYieldComputed,
      accruedInterestComputed:
        snap.accruedInterest !== null
          ? Number(snap.accruedInterest.toFixed(2))
          : bond.accruedInterestComputed,
      tenureRemainingDays: snap.daysToMaturity,
    }
  } catch (err) {
    logger.warn(
      { err, isin: bond.isin, slug: bond.slug },
      'Bond refresh failed; serving stored values.',
    )
    return bond
  }
}

/** Vectorised form for query results. */
export const refreshBondsList = <T extends AnyBond>(bonds: T[]): T[] =>
  bonds.map(refreshBondMath)
