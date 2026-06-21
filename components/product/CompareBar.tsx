'use client'

import { X } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'

import { COMPARE_MAX, useCompare } from './compare-context'

export function CompareBar() {
  const { isins, hydrated, remove, clear } = useCompare()

  if (!hydrated || isins.length === 0) return null

  const compareHref = `/compare?bonds=${isins.join(',')}`

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] border-t border-border bg-background shadow-lg">
      <div className="mx-auto flex max-w-[80rem] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Compare ({isins.length} of {COMPARE_MAX})
          </span>
          <ul className="flex flex-wrap gap-1.5">
            {isins.map((isin) => (
              <li key={isin}>
                <button
                  type="button"
                  onClick={() => remove(isin)}
                  aria-label={`Remove ${isin} from compare list`}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-foreground/5 px-2 py-0.5 text-xs hover:border-primary hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className="font-mono">{isin}</span>
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear
          </Button>
          <Link
            href={compareHref}
            className="inline-flex items-center justify-center gap-2 rounded-[var(--radius)] bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Compare now
          </Link>
        </div>
      </div>
    </div>
  )
}
