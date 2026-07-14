'use client'

import { useMemo, useState } from 'react'

import { CalcLabel, DateInput, NumberInput, SelectInput } from './inputs'
import { IndicativeValue } from '@/components/product/IndicativeValue'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Button } from '@/components/ui/button'
import {
  calculateCurrentYield,
  calculateYTM,
  type CouponFrequency,
} from '@/lib/bond-math'
import { formatPct } from '@/lib/format'

type FrequencyOption = CouponFrequency

const FREQUENCY_OPTIONS: { value: FrequencyOption; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'semi_annual', label: 'Semi-annual' },
  { value: 'annual', label: 'Annual' },
]

const FREQUENCY_MONTHS: Record<FrequencyOption, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  annual: 12,
}

const todayPlusDays = (days: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

const addYears = (yyyymmdd: string, years: number): Date => {
  const [y, m, d] = yyyymmdd.split('-').map(Number)
  const out = new Date(y!, (m ?? 1) - 1, d ?? 1)
  // Years may be a fraction; convert to whole + fractional days.
  const wholeYears = Math.floor(years)
  const fractionalYearDays = Math.round((years - wholeYears) * 365)
  out.setFullYear(out.getFullYear() + wholeYears)
  out.setDate(out.getDate() + fractionalYearDays)
  return out
}

const addMonths = (d: Date, months: number): Date => {
  const out = new Date(d)
  out.setMonth(out.getMonth() + months)
  return out
}

const dayDiff = (a: Date, b: Date): number =>
  Math.round((b.getTime() - a.getTime()) / 86_400_000)

const DEFAULT_TOOLTIP =
  'This is an indicative calculation based on the inputs you have entered. Actual YTM depends on the precise cashflow schedule, settlement conventions, and may vary.'

type Props = {
  headline?: string | null
  subheadline?: string | null
  disclaimer?: unknown
}

export function YTMCalculator({ headline, subheadline, disclaimer }: Props) {
  const [faceValue, setFaceValue] = useState<number | ''>(1000)
  const [price, setPrice] = useState<number | ''>(1000)
  const [coupon, setCoupon] = useState<number | ''>(9.0)
  const [maturityValue, setMaturityValue] = useState<number | ''>('')
  const [frequency, setFrequency] = useState<FrequencyOption>('annual')
  const [years, setYears] = useState<number | ''>(5)
  const [settlement, setSettlement] = useState<string>(todayPlusDays(2))

  const isZeroCoupon = coupon === 0

  const reset = () => {
    setFaceValue(1000)
    setPrice(1000)
    setCoupon(9.0)
    setMaturityValue('')
    setFrequency('annual')
    setYears(5)
    setSettlement(todayPlusDays(2))
  }

  const result = useMemo(() => {
    if (
      faceValue === '' ||
      price === '' ||
      coupon === '' ||
      years === '' ||
      !settlement ||
      (coupon === 0 && maturityValue === '')
    ) {
      return { kind: 'idle' as const }
    }
    try {
      const settlementDate = new Date(settlement)
      if (Number.isNaN(settlementDate.getTime())) {
        return { kind: 'error' as const, message: 'Settlement date is invalid.' }
      }
      const maturityDate = addYears(settlement, years as number)
      // Default first-coupon date: one frequency period after settlement.
      const firstCouponDate =
        coupon === 0
          ? settlementDate
          : addMonths(settlementDate, FREQUENCY_MONTHS[frequency])

      const ytm = calculateYTM({
        faceValue: faceValue as number,
        pricePerBond: price as number,
        couponRate: coupon as number,
        couponFrequency: frequency,
        settlementDate,
        maturityDate,
        firstCouponDate,
        maturityValue: coupon === 0 ? (maturityValue as number) : undefined,
      })
      const currentYield = calculateCurrentYield({
        couponRate: coupon as number,
        faceValue: faceValue as number,
        pricePerBond: price as number,
      })
      const days = dayDiff(settlementDate, maturityDate)
      return {
        kind: 'ok' as const,
        ytm,
        currentYield,
        days,
      }
    } catch (err) {
      return {
        kind: 'error' as const,
        message: err instanceof Error ? err.message : 'Computation failed.',
      }
    }
  }, [faceValue, price, coupon, maturityValue, frequency, years, settlement])

  return (
    <div className="rounded-[var(--radius)] border border-border bg-background p-4 sm:p-6">
      {headline ? (
        <h2 className="text-2xl font-semibold sm:text-3xl">{headline}</h2>
      ) : (
        <h2 className="text-2xl font-semibold sm:text-3xl">
          YTM Calculator
        </h2>
      )}
      {subheadline ? (
        <p className="mt-2 text-sm text-muted">{subheadline}</p>
      ) : (
        <p className="mt-2 text-sm text-muted">
          Estimate the yield to maturity for a bond given its current price,
          coupon, and remaining tenure.
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Inputs */}
        <div className="space-y-4">
          <CalcLabel>Inputs</CalcLabel>
          <NumberInput
            id="ytm-face-value"
            label="Face Value (INR)"
            value={faceValue}
            onChange={setFaceValue}
            min={1}
            step={1}
            unit="₹"
          />
          <NumberInput
            id="ytm-price"
            label="Current Market Price (INR)"
            value={price}
            onChange={setPrice}
            min={0.01}
            step={0.01}
            unit="₹"
          />
          <NumberInput
            id="ytm-coupon"
            label="Coupon Rate (% p.a.)"
            value={coupon}
            onChange={setCoupon}
            min={0}
            step={0.01}
            unit="%"
            help={
              isZeroCoupon
                ? 'Set to 0 for a zero-coupon bond — enter the redemption amount below instead of a rate.'
                : undefined
            }
          />
          {isZeroCoupon ? (
            <NumberInput
              id="ytm-maturity-value"
              label="Maturity Value (INR)"
              value={maturityValue}
              onChange={setMaturityValue}
              min={0.01}
              step={0.01}
              unit="₹"
              help="The amount paid at maturity for a zero-coupon bond — not the face value. This is what YTM is calculated against."
            />
          ) : null}
          <SelectInput<FrequencyOption>
            id="ytm-frequency"
            label="Coupon Frequency"
            value={frequency}
            onChange={setFrequency}
            options={FREQUENCY_OPTIONS}
          />
          <NumberInput
            id="ytm-years"
            label="Years to Maturity"
            value={years}
            onChange={setYears}
            min={0.1}
            step={0.1}
            unit="yrs"
            help="Decimals allowed (e.g. 2.5 for 2 years 6 months)."
          />
          <DateInput
            id="ytm-settlement"
            label="Settlement Date"
            value={settlement}
            onChange={setSettlement}
            help="Defaults to today + 2 days (T+2)."
          />

          <div className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>

        {/* Outputs */}
        <div className="space-y-5 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4">
          <CalcLabel>Results</CalcLabel>
          {result.kind === 'idle' ? (
            <p className="text-sm text-muted">
              Fill in all inputs to see results.
            </p>
          ) : result.kind === 'error' ? (
            <div className="rounded-[var(--radius)] border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              Cannot compute YTM with these inputs.
              <div className="mt-1 text-xs opacity-80">{result.message}</div>
            </div>
          ) : (
            <div className="space-y-4">
              <IndicativeValue
                size="xl"
                value={formatPct(result.ytm, 2)}
                suffix="%"
                label="YTM (annualised)"
                tooltipText={DEFAULT_TOOLTIP}
              />
              <IndicativeValue
                size="md"
                value={
                  result.currentYield === null
                    ? '—'
                    : formatPct(result.currentYield, 2)
                }
                suffix={result.currentYield === null ? '' : '%'}
                label="Current Yield"
                tooltipText={DEFAULT_TOOLTIP}
              />
              <div>
                <CalcLabel>Days to Maturity</CalcLabel>
                <div className="mt-1 text-lg font-semibold tabular-nums">
                  {result.days.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {disclaimer ? (
        <div className="mt-6 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-sm text-muted">
          <RichTextRenderer content={disclaimer} />
        </div>
      ) : (
        <p className="mt-6 text-xs text-muted">
          Real-world YTM depends on the precise cashflow schedule and
          prevailing market price; please consult your relationship manager
          before any transaction.
        </p>
      )}
    </div>
  )
}
