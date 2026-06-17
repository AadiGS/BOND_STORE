'use client'

import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'

export type AccordionItem = {
  id: string | number
  title: ReactNode
  content: ReactNode
}

type Props = {
  items: AccordionItem[]
  allowMultiple?: boolean
  defaultOpenIndex?: number
  className?: string
}

export function Accordion({
  items,
  allowMultiple = false,
  defaultOpenIndex = -1,
  className,
}: Props) {
  const [openSet, setOpenSet] = useState<Set<number>>(
    () => new Set(defaultOpenIndex >= 0 ? [defaultOpenIndex] : []),
  )

  const toggle = (i: number) => {
    setOpenSet((prev) => {
      const next = new Set(prev)
      if (next.has(i)) {
        next.delete(i)
      } else {
        if (!allowMultiple) next.clear()
        next.add(i)
      }
      return next
    })
  }

  return (
    <div className={cn('divide-y divide-border rounded-[var(--radius)] border border-border', className)}>
      {items.map((item, i) => {
        const isOpen = openSet.has(i)
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => toggle(i)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium hover:bg-primary/5"
              aria-expanded={isOpen}
            >
              <span>{item.title}</span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-muted transition-transform',
                  isOpen ? 'rotate-180' : 'rotate-0',
                )}
              />
            </button>
            {isOpen ? (
              <div className="px-4 pb-4 text-sm text-muted">{item.content}</div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
