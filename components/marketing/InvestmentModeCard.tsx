'use client'

/**
 * Distinct expand-pattern card for "Ways to invest" on the MF page.
 *
 * Each card shows icon + name + one-line description. A "What this means
 * in practice" link reveals an italic example. Pattern is intentionally
 * different from a generic accordion — the affordance is a phrase, not a
 * chevron, and the revealed content uses italic prose with a left border.
 *
 * IMPORTANT: `icon` is accepted as a pre-rendered ReactNode, not as a
 * LucideIcon component. Lucide icons are React forwardRef components
 * (functions with methods) and React Server Components cannot serialise
 * functions across the RSC boundary. The parent server component renders
 * the icon JSX itself (e.g. `<Wallet className="h-5 w-5" />`) and passes
 * the resulting element through — that IS serialisable.
 */

import { useState } from 'react'

import type { ReactNode } from 'react'

type Props = {
  icon: ReactNode
  name: string
  oneLiner: string
  example: string
}

export function InvestmentModeCard({
  icon,
  name,
  oneLiner,
  example,
}: Props) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-2xl border border-border bg-background p-5 transition hover:border-primary/40 sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-foreground">{name}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{oneLiner}</p>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="mt-3 text-xs font-medium text-primary underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {open
              ? 'Hide example'
              : 'What this means in practice →'}
          </button>
          {open ? (
            <div className="mt-3 border-l-2 border-primary/40 pl-4">
              <p className="font-fraunces text-sm italic leading-relaxed text-foreground">
                {example}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
