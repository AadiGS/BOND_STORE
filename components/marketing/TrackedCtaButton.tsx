'use client'

import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { trackEvent, type AnalyticsParams } from '@/lib/analytics'

/**
 * Client wrapper for CTAs rendered inside Server Component marketing pages
 * (e.g. AboutPage) that still need a GA4 click event. Server Components
 * can't hand a plain closure down to a native element's onClick, hence this
 * dedicated boundary.
 */
export function TrackedCtaButton({
  href,
  newTab,
  variant,
  size,
  className,
  children,
  eventName,
  eventParams,
}: {
  href: string
  newTab?: boolean
  variant?: 'solid' | 'outline' | 'ghost' | 'inverted'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  children: ReactNode
  eventName: string
  eventParams?: AnalyticsParams
}) {
  return (
    <Button
      href={href}
      newTab={newTab}
      variant={variant}
      size={size}
      className={className}
      onClick={() => trackEvent(eventName, eventParams)}
    >
      {children}
    </Button>
  )
}
