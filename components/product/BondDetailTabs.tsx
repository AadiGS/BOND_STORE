'use client'

import { useState, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Tab = { id: string; label: string; content: ReactNode }

type Props = {
  tabs: Tab[]
  defaultId?: string
}

export function BondDetailTabs({ tabs, defaultId }: Props) {
  const [active, setActive] = useState(defaultId ?? tabs[0]?.id ?? '')
  const visible = tabs.filter((t) => t.content)
  const current = visible.find((t) => t.id === active) ?? visible[0]
  if (!current) return null

  return (
    <div>
      <div
        role="tablist"
        className="flex flex-wrap gap-1 border-b border-border"
      >
        {visible.map((t) => {
          const isActive = t.id === current.id
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(t.id)}
              className={cn(
                'px-3 py-2 text-sm font-medium transition border-b-2',
                isActive
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          )
        })}
      </div>
      <div className="py-6">{current.content}</div>
    </div>
  )
}
