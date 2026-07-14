'use client'

import { useFormFields } from '@payloadcms/ui'
import React, { useMemo } from 'react'

import {
  calculateAccruedInterest,
  calculateCompoundedValue,
  calculateCumulativeYTM,
  calculateCurrentYield,
  calculateYTM,
  daysToNextCoupon,
  type CouponFrequency,
} from '../../lib/bond-math'

const FREQUENCY_MONTHS: Record<CouponFrequency, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  annual: 12,
}

const addCalendarMonths = (d: Date, months: number): Date => {
  const out = new Date(d)
  const day = out.getDate()
  out.setDate(1)
  out.setMonth(out.getMonth() + months)
  const lastDay = new Date(out.getFullYear(), out.getMonth() + 1, 0).getDate()
  out.setDate(Math.min(day, lastDay))
  return out
}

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
  ytm: number | null
  cy: number | null
  acc: number | null
  next: ReturnType<typeof daysToNextCoupon> | null
  error: string | null
}

const compute = (raw: {
  faceValue: unknown
  pricePerBond: unknown
  maturityValue: unknown
  couponRate: unknown
  payoutStructure: unknown
  payoutFrequency: unknown
  settlementDate: unknown
  firstCouponDate: unknown
  maturityDate: unknown
  issueDate: unknown
}): Computed => {
  const out: Computed = { ytm: null, cy: null, acc: null, next: null, error: null }

  const faceValue = parseNum(raw.faceValue)
  const pricePerBond = parseNum(raw.pricePerBond)
  const maturityValue = parseNum(raw.maturityValue)
  const couponRate = parseNum(raw.couponRate)
  const payoutFrequency = (typeof raw.payoutFrequency === 'string'
    ? raw.payoutFrequency
    : null) as CouponFrequency | null
  const payoutStructure =
    typeof raw.payoutStructure === 'string' ? raw.payoutStructure : null

  let settlementDate = parseDate(raw.settlementDate)
  if (!settlementDate) {
    settlementDate = new Date()
    settlementDate.setDate(settlementDate.getDate() + 2)
  }
  const maturityDate = parseDate(raw.maturityDate)
  const issueDate = parseDate(raw.issueDate)
  let firstCouponDate = parseDate(raw.firstCouponDate)

  if (!faceValue || !pricePerBond || !maturityDate) return out

  try {
    if (payoutStructure === 'zero_coupon') {
      // Maturity value not filled in yet -- normal mid-edit state, not an
      // error. YTM against face value would be wrong (face value isn't the
      // redemption amount), so show "—" rather than a misleading number.
      if (maturityValue == null) return out
      out.ytm = calculateYTM({
        faceValue,
        pricePerBond,
        couponRate: 0,
        couponFrequency: 'annual',
        settlementDate,
        maturityDate,
        maturityValue,
      })
      return out
    }

    if (payoutStructure === 'cumulative') {
      if (!payoutFrequency || couponRate == null || !issueDate) return out
      const maturityValue = calculateCompoundedValue({
        faceValue,
        couponRate,
        compoundingFrequency: payoutFrequency,
        fromDate: issueDate,
        toDate: maturityDate,
      })
      out.ytm = calculateCumulativeYTM({
        pricePerBond,
        maturityValue,
        settlementDate,
        maturityDate,
      })
      const accretedNow = calculateCompoundedValue({
        faceValue,
        couponRate,
        compoundingFrequency: payoutFrequency,
        fromDate: issueDate,
        toDate: settlementDate,
      })
      out.acc = accretedNow - faceValue
      // No periodic income and no next-coupon schedule on a cumulative bond.
      return out
    }

    if (!payoutFrequency || couponRate == null) return out
    if (!firstCouponDate && issueDate) {
      firstCouponDate = addCalendarMonths(issueDate, FREQUENCY_MONTHS[payoutFrequency])
    }
    if (!firstCouponDate) return out

    out.ytm = calculateYTM({
      faceValue,
      pricePerBond,
      couponRate,
      couponFrequency: payoutFrequency,
      settlementDate,
      maturityDate,
      firstCouponDate,
    })
    out.cy = calculateCurrentYield({ couponRate, faceValue, pricePerBond })
    const lastCoupon = addCalendarMonths(
      firstCouponDate,
      -FREQUENCY_MONTHS[payoutFrequency],
    )
    out.acc = calculateAccruedInterest({
      faceValue,
      couponRate,
      couponFrequency: payoutFrequency,
      lastCouponDate: lastCoupon,
      settlementDate,
    })
    out.next = daysToNextCoupon({
      couponFrequency: payoutFrequency,
      firstCouponDate,
      settlementDate,
      maturityDate,
    })
  } catch (err) {
    out.error = err instanceof Error ? err.message : 'Computation failed.'
  }

  return out
}

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <>
    <div style={{ fontWeight: 500 }}>{label}</div>
    <div style={{ fontFamily: 'var(--font-mono, monospace)' }}>{value}</div>
  </>
)

const fmtPct = (n: number | null) => (n == null ? '—' : `${n.toFixed(4)}%`)
const fmtInr = (n: number | null) => (n == null ? '—' : `${n.toFixed(2)} INR`)
const fmtDate = (d: Date | null) =>
  d ? d.toISOString().slice(0, 10) : '—'

export const BondYieldPreview: React.FC = () => {
  const raw = useFormFields(([fields]) => ({
    faceValue: fields.faceValue?.value,
    pricePerBond: fields.pricePerBond?.value,
    maturityValue: fields.maturityValue?.value,
    couponRate: fields.couponRate?.value,
    payoutStructure: fields.payoutStructure?.value,
    payoutFrequency: fields.payoutFrequency?.value,
    settlementDate: fields.settlementDate?.value,
    firstCouponDate: fields.firstCouponDate?.value,
    maturityDate: fields.maturityDate?.value,
    issueDate: fields.issueDate?.value,
  }))

  const result = useMemo(
    () => compute(raw),
    // raw is a new object reference each render; only re-compute when its
    // tracked fields actually change. eslint-disable-next-line is intentional.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      raw.faceValue,
      raw.pricePerBond,
      raw.maturityValue,
      raw.couponRate,
      raw.payoutStructure,
      raw.payoutFrequency,
      raw.settlementDate,
      raw.firstCouponDate,
      raw.maturityDate,
      raw.issueDate,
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
      <h4 style={{ margin: 0, marginBottom: 12 }}>Live Yield Preview</h4>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'max-content 1fr',
          columnGap: 16,
          rowGap: 6,
        }}
      >
        <Row label="YTM" value={fmtPct(result.ytm)} />
        <Row label="Current Yield" value={fmtPct(result.cy)} />
        <Row label="Accrued Interest" value={fmtInr(result.acc)} />
        <Row
          label="Days to Next Coupon"
          value={result.next ? `${result.next.daysToNext} days` : '—'}
        />
        <Row
          label="Next Coupon Date"
          value={fmtDate(result.next?.nextCouponDate ?? null)}
        />
        <Row
          label="Coupons Remaining"
          value={result.next ? String(result.next.totalCouponsRemaining) : '—'}
        />
      </div>
      {result.error ? (
        <p style={{ color: 'var(--theme-error-500)', marginTop: 12, marginBottom: 0 }}>
          {result.error}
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
        Recomputed live as you edit. Saved values below update on save.
      </p>
    </div>
  )
}

export default BondYieldPreview
