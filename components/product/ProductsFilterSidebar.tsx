'use client'

import { X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'

const CATEGORY_OPTS = [
  { value: 'fixed_deposit', label: 'Fixed Deposit' },
  { value: 'pre_ipo_equity', label: 'Pre-IPO Equity' },
  { value: 'life_insurance', label: 'Life Insurance' },
  { value: 'general_insurance', label: 'General Insurance' },
  { value: 'health_insurance', label: 'Health Insurance' },
  { value: 'loan_personal', label: 'Personal Loan' },
  { value: 'loan_home', label: 'Home Loan' },
  { value: 'loan_mortgage', label: 'Mortgage Loan' },
  { value: 'loan_business', label: 'Business Loan' },
  { value: 'estate_planning', label: 'Estate Planning' },
  { value: 'pms', label: 'PMS' },
  { value: 'aif', label: 'AIF' },
  { value: 'other', label: 'Other' },
]

const parseCsv = (v: string | null): string[] =>
  v ? v.split(',').filter(Boolean) : []

type Props = {
  providers?: string[]
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-border pb-4">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h4>
      <div className="mt-2 space-y-1.5">{children}</div>
    </div>
  )
}

export function ProductsFilterSidebar({ providers = [] }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggle = (param: string, value: string, checked: boolean) => {
    const current = parseCsv(searchParams.get(param))
    const next = checked
      ? Array.from(new Set([...current, value]))
      : current.filter((v) => v !== value)
    const params = new URLSearchParams(searchParams.toString())
    if (next.length) params.set(param, next.join(','))
    else params.delete(param)
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }

  const clearAll = () => router.push(pathname)

  const selectedCategories = parseCsv(searchParams.get('category'))
  const selectedProviders = parseCsv(searchParams.get('provider'))
  const activeCount = selectedCategories.length + selectedProviders.length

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
        {CATEGORY_OPTS.map((o) => {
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
      </Section>

      {providers.length > 0 ? (
        <Section title="Provider">
          {providers.map((p) => {
            const checked = selectedProviders.includes(p)
            return (
              <label key={p} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => toggle('provider', p, e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                <span>{p}</span>
              </label>
            )
          })}
        </Section>
      ) : null}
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
