import type { CSSProperties, ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Props = {
  children: ReactNode
  className?: string
  style?: CSSProperties
  /** Vertical padding intensity. */
  pad?: 'sm' | 'md' | 'lg' | 'none'
  /** Optional id for in-page anchors. */
  id?: string
}

const PAD: Record<NonNullable<Props['pad']>, string> = {
  none: '',
  sm: 'py-8 sm:py-10',
  md: 'py-12 sm:py-16',
  lg: 'py-16 sm:py-24',
}

export function Section({
  children,
  className,
  style,
  pad = 'md',
  id,
}: Props) {
  return (
    <section id={id} className={cn(PAD[pad], className)} style={style}>
      {children}
    </section>
  )
}
