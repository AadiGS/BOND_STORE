'use client'

import { X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'

type CheckGroup = {
  param: string
  label: string
  options: Array<{ value: string; label: string }>
}

const GROUPS: CheckGroup[] = [
  {
    param: 'issuerType',
    label: 'Issuer Type',
    options: [
      { value: 'corporate', label: 'Corporate' },
      { value: 'psu', label: 'PSU' },
      { value: 'government', label: 'Government' },
      { value: 'nbfc', label: 'NBFC' },
      { value: 'bank', label: 'Bank' },
      { value: 'housing_finance', label: 'Housing Finance' },
      { value: 'msme', label: 'MSME' },
    ],
  },
  {
    param: 'ratingTier',
    label: 'Credit Rating',
    options: [
      { value: 'AAA', label: 'AAA' },
      { value: 'AA', label: 'AA' },
      { value: 'A', label: 'A' },
      { value: 'BBB', label: 'BBB+ and below' },
    ],
  },
  {
    param: 'tenure',
    label: 'Tenure',
    options: [
      { value: 'ultra_short', label: 'Ultra-short (<90d)' },
      { value: 'short', label: 'Short (90d–3y)' },
      { value: 'medium', label: 'Medium (3–7y)' },
      { value: 'long', label: 'Long (>7y)' },
    ],
  },
  {
    param: 'payoutFrequency',
    label: 'Payout',
    options: [
      { value: 'monthly', label: 'Monthly' },
      { value: 'quarterly', label: 'Quarterly' },
      { value: 'semi_annual', label: 'Semi-annual' },
      { value: 'annual', label: 'Annual' },
    ],
  },
  {
    param: 'security',
    label: 'Security',
    options: [
      { value: 'secured', label: 'Secured' },
      { value: 'unsecured', label: 'Unsecured' },
    ],
  },
  {
    param: 'listing',
    label: 'Listing',
    options: [
      { value: 'nse', label: 'NSE' },
      { value: 'bse', label: 'BSE' },
      { value: 'both', label: 'NSE + BSE' },
    ],
  },
  {
    param: 'taxStatus',
    label: 'Tax Status',
    options: [
      { value: 'tax_free', label: 'Tax-Free' },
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

export function BondsFilterSidebar() {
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

  const clearAll = () => {
    router.push(pathname)
  }

  const activeCount = GROUPS.reduce(
    (sum, g) => sum + parseCsv(searchParams.get(g.param)).length,
    0,
  )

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

      {GROUPS.map((g) => {
        const selected = parseCsv(searchParams.get(g.param))
        return (
          <Section key={g.param} title={g.label}>
            {g.options.map((o) => {
              const checked = selected.includes(o.value)
              return (
                <label
                  key={o.value}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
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

      <Section title="YTM Range (%)">
        <div className="flex items-center gap-2">
          <input
            type="number"
            step="0.1"
            placeholder="Min"
            defaultValue={searchParams.get('ytmMin') ?? ''}
            onBlur={(e) => setRange('ytmMin', e.target.value)}
            className="w-full rounded border border-border px-2 py-1 text-xs"
          />
          <span className="text-xs text-muted">to</span>
          <input
            type="number"
            step="0.1"
            placeholder="Max"
            defaultValue={searchParams.get('ytmMax') ?? ''}
            onBlur={(e) => setRange('ytmMax', e.target.value)}
            className="w-full rounded border border-border px-2 py-1 text-xs"
          />
        </div>
      </Section>

      <Section title="Max Min-Investment (₹)">
        <input
          type="number"
          step="1000"
          placeholder="e.g. 100000"
          defaultValue={searchParams.get('minInvestmentMax') ?? ''}
          onBlur={(e) => setRange('minInvestmentMax', e.target.value)}
          className="w-full rounded border border-border px-2 py-1 text-xs"
        />
      </Section>
    </div>
  )

  return (
    <>
      <div className="lg:hidden">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMobileOpen(true)}
          className="w-full"
        >
          Filters {activeCount > 0 ? `(${activeCount})` : ''}
        </Button>
        {mobileOpen ? (
          <div
            className="fixed inset-0 z-[95] flex"
            role="dialog"
            aria-modal="true"
          >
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
