/**
 * Server-side presentation adapter over the Cashflow Generator.
 *
 * Turns a bond document into a serialisable view model for the public detail
 * page (and any future API / admin surface). It performs NO financial or
 * schedule math — it only calls the generator (`remainingSchedule`,
 * `cashflowSummary`) and maps dates to ISO strings so the result can cross the
 * server → client boundary. The generator stays the single source of truth.
 */

import {
  type BondCashflowInput,
  cashflowSummary,
  dayDiff,
  getSettlementDate,
  remainingSchedule,
} from './cashflow-generator'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBond = Record<string, any>

/** A remaining cashflow row, dates as ISO strings for client serialisation. */
export type CashflowRowVM = {
  date: string
  recordDate: string | null
  couponRate: number
  couponAmount: number
  redemptionAmount: number
  amount: number
  isMaturity: boolean
}

export type CashflowSummaryVM = {
  remainingCouponPayments: number
  nextInterestPaymentDate: string | null
  nextRecordDate: string | null
  finalRedemptionDate: string | null
  remainingPrincipal: number
  totalRemainingCashflows: number
}

export type BondCashflowView =
  | {
      kind: 'periodic'
      faceValue: number | null
      rows: CashflowRowVM[]
      summary: CashflowSummaryVM
    }
  | {
      kind: 'at_maturity'
      structure: 'zero_coupon' | 'cumulative'
      maturityDate: string | null
      redemptionValue: number | null
      currentPrice: number | null
      targetYtm: number | null
      daysRemaining: number
    }
  /** Periodic bond with no remaining future cashflows, or insufficient data —
   *  nothing to render (hide the section). */
  | { kind: 'none' }

const num = (v: unknown): number | null => {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

const toDate = (v: unknown): Date | null => {
  if (!v) return null
  const d = v instanceof Date ? v : new Date(v as string)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Build the cashflow view model for a bond document. Pure wiring: bond fields →
 * BondCashflowInput → generator → serialisable VM.
 */
export function buildBondCashflowView(bond: AnyBond): BondCashflowView {
  const structure =
    typeof bond?.payoutStructure === 'string' ? bond.payoutStructure : null
  const settlement = getSettlementDate()
  const maturityDate = toDate(bond?.maturityDate)

  // Zero-coupon / cumulative: no schedule table, just a maturity summary.
  if (structure === 'zero_coupon' || structure === 'cumulative') {
    return {
      kind: 'at_maturity',
      structure,
      maturityDate: maturityDate ? maturityDate.toISOString() : null,
      redemptionValue: num(bond?.maturityValue),
      currentPrice: num(bond?.pricePerBond),
      targetYtm: num(bond?.targetYtm),
      daysRemaining: maturityDate
        ? Math.max(0, dayDiff(settlement, maturityDate))
        : 0,
    }
  }

  const input: BondCashflowInput = {
    payoutStructure: structure,
    faceValue: num(bond?.faceValue),
    couponRate: num(bond?.couponRate),
    couponFrequency: bond?.payoutFrequency ?? null,
    firstCouponDate: toDate(bond?.firstCouponDate),
    maturityDate,
    recordDateOffsetDays: num(bond?.recordDateOffsetDays),
    maturityValue: num(bond?.maturityValue),
    couponRateSchedule: Array.isArray(bond?.couponRateSchedule)
      ? bond.couponRateSchedule
      : null,
  }

  const remaining = remainingSchedule(input, settlement)
  if (remaining.length === 0) return { kind: 'none' }

  const summary = cashflowSummary(input, settlement)
  const rows: CashflowRowVM[] = remaining.map((r) => ({
    date: r.date.toISOString(),
    recordDate: r.recordDate ? r.recordDate.toISOString() : null,
    couponRate: r.couponRate,
    couponAmount: r.couponAmount,
    redemptionAmount: r.redemptionAmount,
    amount: r.amount,
    isMaturity: r.redemptionAmount > 0,
  }))

  return {
    kind: 'periodic',
    faceValue: num(bond?.faceValue),
    rows,
    summary: {
      remainingCouponPayments: summary.remainingCouponPayments,
      nextInterestPaymentDate: summary.nextInterestPaymentDate
        ? summary.nextInterestPaymentDate.toISOString()
        : null,
      nextRecordDate: summary.nextRecordDate
        ? summary.nextRecordDate.toISOString()
        : null,
      finalRedemptionDate: summary.finalRedemptionDate
        ? summary.finalRedemptionDate.toISOString()
        : null,
      remainingPrincipal: summary.remainingPrincipal,
      totalRemainingCashflows: summary.totalRemainingCashflows,
    },
  }
}
