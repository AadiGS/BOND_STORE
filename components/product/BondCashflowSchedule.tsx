'use client'

import React from 'react'

import type { BondCashflowView, CashflowRowVM } from '@/lib/cashflow-view'
import { formatDay, formatINR, formatPct } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * Pure presentation of a bond's cashflow schedule. All figures come pre-computed
 * from the Cashflow Generator (via lib/cashflow-view); this component only
 * formats and lays them out — it performs NO financial or schedule math.
 */

const money = (n: number | null | undefined): string => {
  if (n == null || Number.isNaN(n)) return '—'
  const r = Math.round(n * 100) / 100
  return `₹${formatINR(r, { digits: Number.isInteger(r) ? 0 : 2 })}`
}

const Stat = ({
  label,
  value,
}: {
  label: string
  value: React.ReactNode
}) => (
  <div className="rounded-[var(--radius)] border border-border bg-background p-3">
    <div className="text-[0.65rem] uppercase tracking-wider text-muted">
      {label}
    </div>
    <div className="mt-1 text-sm font-semibold tabular-nums text-foreground">
      {value}
    </div>
  </div>
)

function MaturitySummary({
  view,
}: {
  view: Extract<BondCashflowView, { kind: 'at_maturity' }>
}) {
  const structureLabel =
    view.structure === 'zero_coupon' ? 'Zero-coupon bond' : 'Cumulative bond'
  return (
    <div>
      <p className="text-sm text-muted">
        This is a {structureLabel.toLowerCase()} — the entire return is paid in a
        single payment at maturity, so there is no periodic coupon schedule.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Maturity date" value={formatDay(view.maturityDate)} />
        <Stat label="Redemption value" value={money(view.redemptionValue)} />
        <Stat label="Current price" value={money(view.currentPrice)} />
        <Stat
          label="Target YTM"
          value={
            view.targetYtm != null ? `${formatPct(view.targetYtm)}%` : '—'
          }
        />
        <Stat label="Days remaining" value={view.daysRemaining.toLocaleString('en-IN')} />
      </div>
      <p className="mt-3 text-[0.7rem] text-muted">
        Redemption value and price are indicative and subject to change.
      </p>
    </div>
  )
}

const RateCell = ({ row }: { row: CashflowRowVM }) =>
  row.couponAmount > 0 ? <>{formatPct(row.couponRate)}%</> : <>—</>

function PeriodicSchedule({
  view,
}: {
  view: Extract<BondCashflowView, { kind: 'periodic' }>
}) {
  const { summary, rows } = view
  return (
    <div>
      <p className="text-sm text-muted">
        All upcoming interest and principal payments for this bond. Past payments
        are not shown; the final row includes the principal redemption.
      </p>

      {/* Summary card */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat
          label="Remaining coupon payments"
          value={summary.remainingCouponPayments}
        />
        <Stat
          label="Next interest payment"
          value={formatDay(summary.nextInterestPaymentDate)}
        />
        <Stat label="Next record date" value={formatDay(summary.nextRecordDate)} />
        <Stat
          label="Final redemption date"
          value={formatDay(summary.finalRedemptionDate)}
        />
        <Stat
          label="Remaining principal"
          value={money(summary.remainingPrincipal)}
        />
        <Stat
          label="Total remaining cashflows"
          value={money(summary.totalRemainingCashflows)}
        />
      </div>

      {/* Desktop / tablet table */}
      <div className="mt-5 hidden overflow-x-auto rounded-[var(--radius)] border border-border sm:block">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="bg-foreground/[0.03] text-left">
              <th className="p-3 text-xs font-semibold uppercase tracking-wider text-muted">
                Interest payment date
              </th>
              <th className="p-3 text-xs font-semibold uppercase tracking-wider text-muted">
                Record date
              </th>
              <th className="p-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                Coupon rate
              </th>
              <th className="p-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                Coupon amount
              </th>
              <th className="p-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                Principal redemption
              </th>
              <th className="p-3 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                Total cashflow
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={i}
                className={cn(
                  'border-t border-border tabular-nums',
                  row.isMaturity
                    ? 'bg-primary/[0.06] font-semibold'
                    : 'hover:bg-foreground/[0.02]',
                )}
              >
                <td className="p-3">
                  {formatDay(row.date)}
                  {row.isMaturity ? (
                    <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider text-primary">
                      Maturity
                    </span>
                  ) : null}
                </td>
                <td className="p-3 text-muted">{formatDay(row.recordDate)}</td>
                <td className="p-3 text-right">
                  <RateCell row={row} />
                </td>
                <td className="p-3 text-right">
                  {row.couponAmount > 0 ? money(row.couponAmount) : '—'}
                </td>
                <td className="p-3 text-right">
                  {row.redemptionAmount > 0 ? money(row.redemptionAmount) : '₹0'}
                </td>
                <td className="p-3 text-right font-semibold">
                  {money(row.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="mt-5 space-y-3 sm:hidden">
        {rows.map((row, i) => (
          <div
            key={i}
            className={cn(
              'rounded-[var(--radius)] border p-3',
              row.isMaturity
                ? 'border-primary/40 bg-primary/[0.05]'
                : 'border-border bg-background',
            )}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">{formatDay(row.date)}</div>
              {row.isMaturity ? (
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider text-primary">
                  Maturity
                </span>
              ) : null}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs tabular-nums">
              <div className="text-muted">Record date</div>
              <div className="text-right">{formatDay(row.recordDate)}</div>
              <div className="text-muted">Coupon rate</div>
              <div className="text-right">
                <RateCell row={row} />
              </div>
              <div className="text-muted">Coupon amount</div>
              <div className="text-right">
                {row.couponAmount > 0 ? money(row.couponAmount) : '—'}
              </div>
              <div className="text-muted">Principal redemption</div>
              <div className="text-right">
                {row.redemptionAmount > 0 ? money(row.redemptionAmount) : '₹0'}
              </div>
              <div className="font-semibold text-foreground">Total cashflow</div>
              <div className="text-right font-semibold">{money(row.amount)}</div>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[0.7rem] text-muted">
        Coupon amounts and dates are generated from the bond&apos;s terms and are
        indicative. Interest is paid to holders on record as of each record date.
      </p>
    </div>
  )
}

export function BondCashflowSchedule({ view }: { view: BondCashflowView }) {
  if (view.kind === 'none') return null
  if (view.kind === 'at_maturity') return <MaturitySummary view={view} />
  return <PeriodicSchedule view={view} />
}

export default BondCashflowSchedule
