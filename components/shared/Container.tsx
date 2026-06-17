import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Props = {
  children: ReactNode
  className?: string
  size?: 'narrow' | 'medium' | 'wide' | 'full'
}

const SIZE_CLASSES: Record<NonNullable<Props['size']>, string> = {
  narrow: 'max-w-[40rem]',
  medium: 'max-w-[60rem]',
  wide: 'max-w-[80rem]',
  full: 'max-w-none',
}

export function Container({ children, className, size = 'wide' }: Props) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 sm:px-6 lg:px-8',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {children}
    </div>
  )
}
