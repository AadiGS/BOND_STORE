'use client'

/**
 * Accessible accordion for marketing FAQ sections.
 *
 * Uses native <details>/<summary> so the closed/open state survives without
 * any client JS for users who have it disabled, while still supporting
 * smooth open/close animations and proper keyboard semantics in modern
 * browsers. Each item is independently togglable.
 */

import { ChevronDown } from 'lucide-react'

import type { ReactNode } from 'react'

export type FaqItem = {
  q: string
  a: ReactNode
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-background">
      {items.map((item, i) => (
        <details
          key={i}
          className="group px-5 py-4 sm:px-6 sm:py-5 [&_summary::-webkit-details-marker]:hidden"
        >
          <summary className="flex cursor-pointer items-center justify-between gap-4 text-base font-medium text-foreground outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-primary/40">
            <span>{item.q}</span>
            <ChevronDown
              className="h-5 w-5 flex-none text-muted transition-transform duration-200 group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <div className="mt-3 text-sm leading-relaxed text-muted">
            {item.a}
          </div>
        </details>
      ))}
    </div>
  )
}
