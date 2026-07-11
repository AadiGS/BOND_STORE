'use client'

import { Button } from '@/components/ui/button'
import { trackEvent } from '@/lib/analytics'

/**
 * Thin client wrapper around the header's CTA `<Button>`. Header itself is a
 * Server Component (fetches the Header global), and Server Components can't
 * hand a plain closure down to a native element's onClick — hence this
 * dedicated client boundary just for the click-tracking call.
 */
export function HeaderCtaButton({
  href,
  label,
}: {
  href: string
  label: string
}) {
  return (
    <Button
      href={href}
      onClick={() => trackEvent('enquire_click', { cta_location: 'header' })}
    >
      {label}
    </Button>
  )
}
