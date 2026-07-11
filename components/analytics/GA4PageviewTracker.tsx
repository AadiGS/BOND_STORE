'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef } from 'react'

import { useCookieConsent } from '@/components/cookie/cookie-consent-context'
import { trackPageview } from '@/lib/analytics'

/**
 * Next.js App Router navigations are client-side, so GA4's own automatic
 * pageview (fired once by GA4Loader's `gtag('config', ...)` call) only
 * covers the very first page a visitor lands on. This fires a `page_view`
 * event on every subsequent route change so multi-page sessions (e.g. Bonds
 * -> a bond detail -> Enquire) show up correctly in GA4.
 */
function PageviewTrackerInner() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { choice, hydrated } = useCookieConsent()
  const skippedInitial = useRef(false)

  useEffect(() => {
    if (!hydrated || !choice?.analytics) return
    // Skip the first eligible run — it coincides with GA4Loader mounting
    // and sending its own initial pageview, so firing here would double count.
    if (!skippedInitial.current) {
      skippedInitial.current = true
      return
    }
    const qs = searchParams.toString()
    trackPageview(qs ? `${pathname}?${qs}` : pathname)
  }, [pathname, searchParams, choice?.analytics, hydrated])

  return null
}

export function GA4PageviewTracker() {
  return (
    <Suspense fallback={null}>
      <PageviewTrackerInner />
    </Suspense>
  )
}
