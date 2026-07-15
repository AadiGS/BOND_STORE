'use client'

import { useFormFields } from '@payloadcms/ui'
import React, { useMemo } from 'react'

import { bondPriceAt, getSettlementDate } from '../../lib/bond-math'
import {
  addMonths,
  type BondCashflowInput,
  type CouponFrequency,
  FREQUENCY_MONTHS,
  generateSchedule,
  type ScheduledCashflow,
} from '../../lib/cashflow-generator'

const parseDate = (v: unknown): Date | null => {
  if (!v || (typeof v !== 'string' && !(v instanceof Date))) return null
  const d = v instanceof Date ? v : new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

const parseNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

type Computed = {
  price: number | null
  ytm: number | null
  cy: number | null
  acc: number | null
  nextCouponDate: Date | null
  daysToNextCoupon: number | null
  couponsRemaining: number | null
  schedule: ScheduledCashflow[]
  settlement: Date
  note: string | null
}

const parseSchedule = (
  json: unknown,
): { effectiveFrom?: string | Date | null; couponRate?: number | null }[] => {
  if (typeof json !== 'string' || json.length === 0) return []
  try {
    const rows = JSON.parse(json) as Array<{
      effectiveFrom?: unknown
      couponRate?: unknown
    }>
    if (!Array.isArray(rows)) return []
    return rows.map((r) => ({
      effectiveFrom:
        typeof r.effectiveFrom === 'string' ? r.effectiveFrom : null,
      couponRate: parseNum(r.couponRate),
    }))
  } catch {
    return []
  }
}

const build = (raw: {
  faceValue: unknown
  couponRate: unknown
  maturityValue: unknown
  payoutStructure: unknown
  payoutFrequency: unknown
  firstCouponDate: unknown
  maturityDate: unknown
  issueDate: unknown
  recordDateOffsetDays: unknown
  targetYtm: unknown
  couponRateScheduleJson: unknown
}): Computed => {
  const settlement = getSettlementDate()
  const out: Computed = {
    price: null,
    ytm: null,
    cy: null,
    acc: null,
    nextCouponDate: null,
    daysToNextCoupon: null,
    couponsRemaining: null,
    schedule: [],
    settlement,
    note: null,
  }

  const faceValue = parseNum(raw.faceValue)
  const couponRate = parseNum(raw.couponRate)
  const maturityValue = parseNum(raw.maturityValue)
  const targetYtm = parseNum(raw.targetYtm)
  const recordDateOffsetDays = parseNum(raw.recordDateOffsetDays)
  const payoutStructure =
    typeof raw.payoutStructure === 'string' ? raw.payoutStructure : null
  const couponFrequency = (typeof raw.payoutFrequency === 'string'
    ? raw.payoutFrequency
    : null) as CouponFrequency | null
  const maturityDate = parseDate(raw.maturityDate)
  const issueDate = parseDate(raw.issueDate)

  // Mirror the collection hook: derive firstCouponDate from issue + one period
  // when it's not set, so the preview matches what will be saved.
  let firstCouponDate = parseDate(raw.firstCouponDate)
  if (!firstCouponDate && issueDate && couponFrequency) {
    firstCouponDate = addMonths(issueDate, FREQUENCY_MONTHS[couponFrequency])
  }

  const bond: BondCashflowInput & { targetYtm?: number | null } = {
    payoutStructure,
    faceValue,
    couponRate,
    couponFrequency,
    firstCouponDate,
    maturityDate,
    recordDateOffsetDays,
    maturityValue,
    targetYtm,
    couponRateSchedule: parseSchedule(raw.couponRateScheduleJson),
  }

  if (targetYtm == null) {
    out.note = 'Enter a Target YTM to see the derived price.'
    return out
  }
  if (!maturityDate) return out

  const priced = bondPriceAt(bond, settlement)
  out.price = priced.price
  out.ytm = targetYtm
  out.cy = priced.currentYield
  out.acc = priced.accruedInterest
  out.nextCouponDate = priced.nextCouponDate
  out.daysToNextCoupon = priced.daysToNextCoupon

  // Full schedule (with record dates) generated on the fly — never persisted.
  const settledMs = new Date(
    settlement.getFullYear(),
    settlement.getMonth(),
    settlement.getDate(),
  ).getTime()
  out.schedule = generateSchedule(bond).map((r) => ({
    ...r,
    isPast:
      new Date(
        r.date.getFullYear(),
        r.date.getMonth(),
        r.date.getDate(),
      ).getTime() <= settledMs,
  }))
  out.couponsRemaining = out.schedule.filter(
    (r) => !r.isPast && r.couponAmount > 0,
  ).length

  if (out.price === null) {
    out.note =
      payoutStructure === 'zero_coupon' || payoutStructure === 'cumulative'
        ? 'Add the Redemption / Maturity Value to price this bond.'
        : 'Fill in face value, coupon, frequency and dates to price this bond.'
  }

  return out
}

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <>
    <div style={{ fontWeight: 500 }}>{label}</div>
    <div style={{ fontFamily: 'var(--font-mono, monospace)' }}>{value}</div>
  </>
)

const fmtInr = (n: number | null) =>
  n == null ? '—' : `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const fmtPct = (n: number | null) => (n == null ? '—' : `${n.toFixed(4)}%`)
// Local calendar formatting: schedule dates are local-midnight, so toISOString()
// would show the previous day in timezones ahead of UTC (e.g. IST).
const fmtDate = (d: Date | null) =>
  d
    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate(),
      ).padStart(2, '0')}`
    : '—'

export const BondYieldPreview: React.FC = () => {
  const raw = useFormFields(([fields]) => {
    // Reconstruct the variable-coupon array from its flattened row paths
    // (Payload exposes `couponRateSchedule.0.couponRate`, etc.). Serialising to
    // a string gives the memo below a stable dependency.
    const rows: { effectiveFrom: unknown; couponRate: unknown }[] = []
    for (
      let i = 0;
      fields[`couponRateSchedule.${i}.couponRate`] !== undefined ||
      fields[`couponRateSchedule.${i}.effectiveFrom`] !== undefined;
      i++
    ) {
      rows.push({
        effectiveFrom: fields[`couponRateSchedule.${i}.effectiveFrom`]?.value,
        couponRate: fields[`couponRateSchedule.${i}.couponRate`]?.value,
      })
    }
    return {
      faceValue: fields.faceValue?.value,
      couponRate: fields.couponRate?.value,
      maturityValue: fields.maturityValue?.value,
      payoutStructure: fields.payoutStructure?.value,
      payoutFrequency: fields.payoutFrequency?.value,
      firstCouponDate: fields.firstCouponDate?.value,
      maturityDate: fields.maturityDate?.value,
      issueDate: fields.issueDate?.value,
      recordDateOffsetDays: fields.recordDateOffsetDays?.value,
      targetYtm: fields.targetYtm?.value,
      couponRateScheduleJson: JSON.stringify(rows),
    }
  })

  const result = useMemo(
    () => build(raw),
    // raw is a new object reference each render; only recompute when a tracked
    // field actually changes. eslint-disable-next-line is intentional.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      raw.faceValue,
      raw.couponRate,
      raw.maturityValue,
      raw.payoutStructure,
      raw.payoutFrequency,
      raw.firstCouponDate,
      raw.maturityDate,
      raw.issueDate,
      raw.recordDateOffsetDays,
      raw.targetYtm,
    ],
  )

  return (
    <div
      style={{
        border: '1px solid var(--theme-elevation-200)',
        borderRadius: 4,
        padding: 16,
        margin: '16px 0',
        background: 'var(--theme-elevation-50)',
      }}
    >
      <h4 style={{ margin: 0, marginBottom: 12 }}>Live Price Preview</h4>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'max-content 1fr',
          columnGap: 16,
          rowGap: 6,
        }}
      >
        <Row label="Today’s Price (derived)" value={fmtInr(result.price)} />
        <Row label="Target YTM (fixed)" value={fmtPct(result.ytm)} />
        <Row label="Current Yield" value={fmtPct(result.cy)} />
        <Row label="Accrued Interest" value={fmtInr(result.acc)} />
        <Row
          label="Next Coupon Date"
          value={fmtDate(result.nextCouponDate)}
        />
        <Row
          label="Days to Next Coupon"
          value={
            result.daysToNextCoupon != null
              ? `${result.daysToNextCoupon} days`
              : '—'
          }
        />
        <Row
          label="Coupons Remaining"
          value={
            result.couponsRemaining != null
              ? String(result.couponsRemaining)
              : '—'
          }
        />
        <Row label="Settlement (T+2)" value={fmtDate(result.settlement)} />
      </div>

      {result.schedule.length > 0 ? (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 500, marginBottom: 6 }}>
            Generated cashflow schedule
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: 12,
              }}
            >
              <thead>
                <tr style={{ textAlign: 'left' }}>
                  <th style={{ padding: '4px 8px' }}>Payment date</th>
                  <th style={{ padding: '4px 8px' }}>Record date</th>
                  <th style={{ padding: '4px 8px', textAlign: 'right' }}>
                    Coupon
                  </th>
                  <th style={{ padding: '4px 8px', textAlign: 'right' }}>
                    Redemption
                  </th>
                  <th style={{ padding: '4px 8px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {result.schedule.map((r, i) => (
                  <tr
                    key={i}
                    style={{
                      color: r.isPast
                        ? 'var(--theme-elevation-400)'
                        : 'inherit',
                      borderTop: '1px solid var(--theme-elevation-100)',
                    }}
                  >
                    <td style={{ padding: '4px 8px' }}>{fmtDate(r.date)}</td>
                    <td style={{ padding: '4px 8px' }}>
                      {fmtDate(r.recordDate)}
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'right' }}>
                      {r.couponAmount > 0 ? fmtInr(r.couponAmount) : '—'}
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'right' }}>
                      {r.redemptionAmount > 0 ? fmtInr(r.redemptionAmount) : '—'}
                    </td>
                    <td style={{ padding: '4px 8px' }}>
                      {r.isPast ? 'elapsed' : 'remaining'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {result.note ? (
        <p
          style={{
            color: 'var(--theme-warning-500, var(--theme-elevation-500))',
            marginTop: 12,
            marginBottom: 0,
          }}
        >
          {result.note}
        </p>
      ) : null}
      <p
        style={{
          fontSize: 12,
          color: 'var(--theme-elevation-500)',
          marginTop: 12,
          marginBottom: 0,
        }}
      >
        Price is derived from Target YTM as of T+2 and recomputed every day.
        Elapsed coupons are dropped automatically; nothing here is stored.
      </p>
    </div>
  )
}

export default BondYieldPreview
