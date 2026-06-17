import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Props = { children: ReactNode; className?: string }

export function Card({ children, className }: Props) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius)] border border-border bg-background p-6',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardTitle({ children, className }: Props) {
  return (
    <h3 className={cn('text-lg font-semibold', className)}>{children}</h3>
  )
}

export function CardBody({ children, className }: Props) {
  return (
    <div className={cn('mt-2 text-sm text-muted', className)}>{children}</div>
  )
}
