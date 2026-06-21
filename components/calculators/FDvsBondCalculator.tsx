'use client'

import { useMemo, useState } from 'react'

import { CalcLabel, NumberInput, SelectInput } from './inputs'
import { IndicativeValue } from '@/components/product/IndicativeValue'
import { Button } from '@/components/ui/button'
import {
  TAX_BRACKETS,
  computeFDvsBond,
  type Reinvestment,
  type TaxBracket,
} from '@/lib/fd-vs-bond'
import { formatINR, formatPct } from '@/lib/format'

const REINVESTMENT_OPTIONS: { value: Reinvestment; label: string }[] = [
  { value: 'reinvest_same_rate', label: 'Reinvest at same rate' },
  { value: 'no_reinvestment', label: 'No reinvestment (interest paid out)' },
]

const TOOLTIP =
  'Indicative comparison. Actual returns depend on market conditions, exact cashflow timing, holding period treatment, and individual tax circumstances.'

type Props = {
  headline?: string | null
  subheadline?: string | null
}

export function FDvsBondCalculator({ headline, subheadline }: Props) {
  const [amount, setAmount] = useState<number | ''>(500_000)
  const [tenure, setTenure] = useState<number | ''>(5)
  const [fdRate, setFdRate] = useState<number | ''>(7.0)
  const [bondCoupon, setBondCoupon] = useState<number | ''>(9.0)
  const [bondYTM, setBondYTM] = useState<number | ''>(9.5)
  const [bracket, setBracket] = useState<TaxBracket>('slab_30')
  const [reinv, setReinv] = useState<Reinvestment>('reinvest_same_rate')

  const reset = () => {
    setAmount(500_000)
    setTenure(5)
    setFdRate(7.0)
    setBondCoupon(9.0)
    setBondYTM(9.5)
    setBracket('slab_30')
    setReinv('reinvest_same_rate')
  }

  const result = useMemo(() => {
    if (
      amount === '' ||
      tenure === '' ||
      fdRate === '' ||
      bondCoupon === '' ||
      bondYTM === ''
    )
      return { kind: 'idle' as const }
    try {
      return {
        kind: 'ok' as const,
        data: computeFDvsBond({
          amount: amount as number,
          tenureYears: tenure as number,
          fdRate: fdRate as number,
          bondCoupon: bondCoupon as number,
          bondYTM: bondYTM as number,
          taxBracket: bracket,
          reinvestment: reinv,
        }),
      }
    } catch (err) {
      return {
        kind: 'error' as const,
        message: err instanceof Error ? err.message : 'Computation failed.',
      }
    }
  }, [amount, tenure, fdRate, bondCoupon, bondYTM, bracket, reinv])

  return (
    <div className="rounded-[var(--radius)] border border-border bg-background p-4 sm:p-6">
      {headline ? (
        <h2 className="text-2xl font-semibold sm:text-3xl">{headline}</h2>
      ) : (
        <h2 className="text-2xl font-semibold sm:text-3xl">
          FD vs Bond — Post-Tax Comparison
        </h2>
      )}
      {subheadline ? (
        <p className="mt-2 text-sm text-muted">{subheadline}</p>
      ) : (
        <p className="mt-2 text-sm text-muted">
          Compare indicative post-tax outcomes of a bank FD against a listed
          bond held to maturity, given your tax bracket and reinvestment
          assumption. Outputs are illustrative.
        </p>
      )}

      {/* Inputs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <NumberInput
          id="fb-amount"
          label="Investment Amount (INR)"
          value={amount}
          onChange={setAmount}
          min={1}
          step={1}
          unit="₹"
        />
        <NumberInput
          id="fb-tenure"
          label="Tenure (years)"
          value={tenure}
          onChange={setTenure}
          min={0.1}
          step={0.1}
          unit="yrs"
          help="Assumed equal to bond's remaining maturity."
        />
        <NumberInput
          id="fb-fdrate"
          label="FD Interest Rate (% p.a.)"
          value={fdRate}
          onChange={setFdRate}
          min={0}
          step={0.01}
          unit="%"
        />
        <NumberInput
          id="fb-coupon"
          label="Bond Coupon Rate (% p.a.)"
          value={bondCoupon}
          onChange={setBondCoupon}
          min={0}
          step={0.01}
          unit="%"
        />
        <NumberInput
          id="fb-ytm"
          label="Bond Indicative YTM (% p.a.)"
          value={bondYTM}
          onChange={setBondYTM}
          min={0}
          step={0.01}
          unit="%"
          help="From the bond's listing / dealer quote."
        />
        <SelectInput<TaxBracket>
          id="fb-bracket"
          label="Tax Bracket"
          value={bracket}
          onChange={setBracket}
          options={TAX_BRACKETS.map((t) => ({ value: t.value, label: t.label }))}
        />
        <SelectInput<Reinvestment>
          id="fb-reinv"
          label="Reinvestment Assumption"
          value={reinv}
          onChange={setReinv}
          options={REINVESTMENT_OPTIONS}
        />
        <div className="flex items-end">
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            Reset
          </Button>
        </div>
      </div>

      {/* Output panels */}
      {result.kind === 'error' ? (
        <div className="mt-6 rounded-[var(--radius)] border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Cannot compute comparison.
          <div className="mt-1 text-xs opacity-80">{result.message}</div>
        </div>
      ) : result.kind === 'idle' ? (
        <p className="mt-6 text-sm text-muted">
          Fill in all inputs to see the comparison.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {/* FD panel */}
          <div className="space-y-3 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4">
            <CalcLabel>Fixed Deposit</CalcLabel>
            <Row label="Total Earnings (pre-tax)">
              <Money value={result.data.fd.totalEarnings} />
            </Row>
            <Row label="Tax on Interest">
              <Money value={-result.data.fd.taxOnInterest} />
            </Row>
            <Row label="Post-Tax Earnings">
              <Money value={result.data.fd.postTaxEarnings} bold />
            </Row>
            <Row label="Effective Post-Tax Yield">
              <IndicativeValue
                size="sm"
                value={formatPct(result.data.fd.effectivePostTaxYield, 2)}
                suffix="%"
                marker="inline"
                tooltipText={TOOLTIP}
              />
            </Row>
          </div>

          {/* Bond panel */}
          <div className="space-y-3 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4">
            <CalcLabel>Listed Bond</CalcLabel>
            <Row label="Coupon Earnings (pre-tax)">
              <Money value={result.data.bond.couponEarnings} />
            </Row>
            <Row
              label={
                result.data.bond.capitalGainLoss >= 0
                  ? 'Capital Gain at Maturity'
                  : 'Capital Loss at Maturity'
              }
            >
              <Money value={result.data.bond.capitalGainLoss} />
            </Row>
            <Row label="Tax on Coupon">
              <Money value={-result.data.bond.taxOnCoupon} />
            </Row>
            <Row label="Tax on Capital Gain">
              <Money value={-result.data.bond.ltcgOnCapitalGain} />
            </Row>
            <Row label="Post-Tax Earnings">
              <Money value={result.data.bond.postTaxEarnings} bold />
            </Row>
            <Row label="Effective Post-Tax Yield">
              <IndicativeValue
                size="sm"
                value={formatPct(result.data.bond.effectivePostTaxYield, 2)}
                suffix="%"
                marker="inline"
                tooltipText={TOOLTIP}
              />
            </Row>
          </div>

          {/* Comparison strip */}
          <div className="rounded-[var(--radius)] border border-primary/30 bg-primary/[0.04] p-4">
            <CalcLabel>Comparison</CalcLabel>
            {result.data.comparison.winner === 'tie' ? (
              <p className="mt-3 text-sm">
                FD and bond produce roughly equal post-tax earnings over the
                chosen tenure. Indicative.
              </p>
            ) : (
              <>
                <p className="mt-3 text-sm">
                  <strong className="text-primary">
                    {result.data.comparison.winner === 'bond' ? 'Bond' : 'FD'}
                  </strong>{' '}
                  earns approximately
                </p>
                <IndicativeValue
                  size="lg"
                  value={formatINR(result.data.comparison.deltaAmount, { digits: 0 })}
                  prefix="₹"
                  label={
                    typeof tenure === 'number'
                      ? `more post-tax over ${tenure} ${tenure === 1 ? 'year' : 'years'}`
                      : 'more post-tax'
                  }
                  tooltipText={TOOLTIP}
                  marker="pill"
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* Important notes */}
      <div className="mt-6 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-xs text-muted">
        <div className="font-semibold uppercase tracking-wide text-foreground">
          Important Notes
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            This is an illustrative comparison only. Actual returns depend on
            market conditions, exact cashflow timing, holding period treatment,
            and individual tax circumstances.
          </li>
          <li>
            FDs are typically backed by DICGC insurance up to ₹5 lakh per
            depositor per bank. Corporate bonds carry credit risk and are not
            insured.
          </li>
          <li>
            Consult a tax advisor for specific tax implications applicable to
            you.
          </li>
        </ul>
      </div>
    </div>
  )
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/60 py-1.5 last:border-b-0">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-sm">{children}</span>
    </div>
  )
}

/**
 * Money rendered via IndicativeValue so every numeric output bears the
 * indicative marker (HR3). Uses the `inline` marker for compact in-row
 * display — a full pill would bloat the panel.
 */
function Money({ value, bold = false }: { value: number; bold?: boolean }) {
  const sign = value < 0 ? '-' : ''
  const display = `${sign}₹${formatINR(Math.abs(value), { digits: 0 })}`
  return (
    <IndicativeValue
      size="sm"
      marker="inline"
      tooltipText={TOOLTIP}
      value={
        <span
          className={`tabular-nums ${bold ? 'font-semibold text-foreground' : 'text-foreground'}`}
        >
          {display}
        </span>
      }
    />
  )
}
