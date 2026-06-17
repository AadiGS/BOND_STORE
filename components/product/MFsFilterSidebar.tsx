'use client'

import { X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'

type AmcOpt = { id: string | number; name: string; shortName?: string }

type Props = {
  amcs?: AmcOpt[]
}

const CATEGORY_GROUPS: Array<{ label: string; opts: Array<{ value: string; label: string }> }> = [
  {
    label: 'Equity',
    opts: [
      { value: 'equity_large_cap', label: 'Large Cap' },
      { value: 'equity_mid_cap', label: 'Mid Cap' },
      { value: 'equity_small_cap', label: 'Small Cap' },
      { value: 'equity_multi_cap', label: 'Multi Cap' },
      { value: 'equity_flexi_cap', label: 'Flexi Cap' },
      { value: 'equity_elss', label: 'ELSS' },
      { value: 'equity_sectoral', label: 'Sectoral' },
      { value: 'equity_thematic', label: 'Thematic' },
    ],
  },
  {
    label: 'Hybrid',
    opts: [
      { value: 'hybrid_aggressive', label: 'Aggressive' },
      { value: 'hybrid_balanced', label: 'Balanced' },
      { value: 'hybrid_conservative', label: 'Conservative' },
    ],
  },
  {
    label: 'Debt',
    opts: [
      { value: 'debt_liquid', label: 'Liquid' },
      { value: 'debt_short_duration', label: 'Short' },
      { value: 'debt_medium_duration', label: 'Medium' },
      { value: 'debt_long_duration', label: 'Long' },
      { value: 'debt_corporate_bond', label: 'Corporate Bond' },
      { value: 'debt_gilt', label: 'Gilt' },
      { value: 'debt_credit_risk', label: 'Credit Risk' },
    ],
  },
  {
    label: 'Other',
    opts: [
      { value: 'index_fund', label: 'Index Fund' },
      { value: 'etf', label: 'ETF' },
      { value: 'fund_of_funds', label: 'Fund of Funds' },
    ],
  },
]

const SIMPLE_GROUPS = [
  {
    param: 'planType',
    label: 'Plan Type',
    options: [
      { value: 'direct', label: 'Direct' },
      { value: 'regular', label: 'Regular' },
    ],
  },
  {
    param: 'optionType',
    label: 'Option',
    options: [
      { value: 'growth', label: 'Growth' },
      { value: 'idcw_payout', label: 'IDCW Payout' },
      { value: 'idcw_reinvestment', label: 'IDCW Reinvestment' },
    ],
  },
  {
    param: 'riskometer',
    label: 'Risk',
    options: [
      { value: 'low', label: 'Low' },
      { value: 'low_to_moderate', label: 'Low to Moderate' },
      { value: 'moderate', label: 'Moderate' },
      { value: 'moderately_high', label: 'Moderately High' },
      { value: 'high', label: 'High' },
      { value: 'very_high', label: 'Very High' },
    ],
  },
  {
    param: 'sipBucket',
    label: 'Min SIP',
    options: [
      { value: 'under_500', label: '< ₹500' },
      { value: '500_to_1000', label: '₹500–1,000' },
      { value: 'over_1000', label: '> ₹1,000' },
    ],
  },
]

const parseCsv = (v: string | null): string[] =>
  v ? v.split(',').filter(Boolean) : []

const updateParam = (
  base: URLSearchParams,
  key: string,
  values: string[],
): URLSearchParams => {
  const next = new URLSearchParams(base)
  if (values.length === 0) next.delete(key)
  else next.set(key, values.join(','))
  next.delete('page')
  return next
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-border pb-4">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
        {title}
      </h4>
      <div className="mt-2 space-y-1.5">{children}</div>
    </div>
  )
}

export function MFsFilterSidebar({ amcs = [] }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggle = (param: string, value: string, checked: boolean) => {
    const current = parseCsv(searchParams.get(param))
    const next = checked
      ? Array.from(new Set([...current, value]))
      : current.filter((v) => v !== value)
    const newParams = updateParam(
      new URLSearchParams(searchParams.toString()),
      param,
      next,
    )
    router.push(`${pathname}?${newParams.toString()}`)
  }

  const setRange = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString())
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    router.push(`${pathname}?${next.toString()}`)
  }

  const clearAll = () => router.push(pathname)

  const activeCount =
    parseCsv(searchParams.get('category')).length +
    parseCsv(searchParams.get('amc')).length +
    SIMPLE_GROUPS.reduce(
      (sum, g) => sum + parseCsv(searchParams.get(g.param)).length,
      0,
    )

  const selectedCategories = parseCsv(searchParams.get('category'))
  const selectedAmcs = parseCsv(searchParams.get('amc'))

  const Content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Filters</h3>
        {activeCount > 0 ? (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-primary hover:underline"
          >
            Clear all ({activeCount})
          </button>
        ) : null}
      </div>

      <Section title="Category">
        {CATEGORY_GROUPS.map((g) => (
          <div key={g.label} className="space-y-1">
            <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted">
              {g.label}
            </div>
            {g.opts.map((o) => {
              const checked = selectedCategories.includes(o.value)
              return (
                <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => toggle('category', o.value, e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>{o.label}</span>
                </label>
              )
            })}
          </div>
        ))}
      </Section>

      {amcs.length > 0 ? (
        <Section title="AMC">
          {amcs.map((a) => {
            const checked = selectedAmcs.includes(String(a.id))
            return (
              <label key={String(a.id)} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => toggle('amc', String(a.id), e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                <span>{a.shortName || a.name}</span>
              </label>
            )
          })}
        </Section>
      ) : null}

      {SIMPLE_GROUPS.map((g) => {
        const selected = parseCsv(searchParams.get(g.param))
        return (
          <Section key={g.param} title={g.label}>
            {g.options.map((o) => {
              const checked = selected.includes(o.value)
              return (
                <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => toggle(g.param, o.value, e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>{o.label}</span>
                </label>
              )
            })}
          </Section>
        )
      })}

      <Section title="3Y CAGR Range (%)">
        <div className="flex items-center gap-2">
          <input
            type="number"
            step="0.5"
            placeholder="Min"
            defaultValue={searchParams.get('returns3YMin') ?? ''}
            onBlur={(e) => setRange('returns3YMin', e.target.value)}
            className="w-full rounded border border-border px-2 py-1 text-xs"
          />
          <span className="text-xs text-muted">to</span>
          <input
            type="number"
            step="0.5"
            placeholder="Max"
            defaultValue={searchParams.get('returns3YMax') ?? ''}
            onBlur={(e) => setRange('returns3YMax', e.target.value)}
            className="w-full rounded border border-border px-2 py-1 text-xs"
          />
        </div>
      </Section>
    </div>
  )

  return (
    <>
      <div className="lg:hidden">
        <Button variant="outline" size="sm" onClick={() => setMobileOpen(true)} className="w-full">
          Filters {activeCount > 0 ? `(${activeCount})` : ''}
        </Button>
        {mobileOpen ? (
          <div className="fixed inset-0 z-[95] flex" role="dialog" aria-modal="true">
            <button
              type="button"
              aria-label="Close filters overlay"
              onClick={() => setMobileOpen(false)}
              className="grow bg-black/40"
            />
            <div className="h-full w-[85%] max-w-sm overflow-y-auto bg-background p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Filters</h3>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close filters"
                  className="text-muted hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4">{Content}</div>
            </div>
          </div>
        ) : null}
      </div>
      <aside className="hidden lg:block">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-[var(--radius)] border border-border bg-background p-5">
          {Content}
        </div>
      </aside>
    </>
  )
}
