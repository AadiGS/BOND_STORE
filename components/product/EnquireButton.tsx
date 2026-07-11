'use client'

import { Button } from '@/components/ui/button'
import { useEnquiryModal } from '@/components/lead/enquiry-modal-context'
import { trackEvent } from '@/lib/analytics'
import { cn } from '@/lib/utils'

type Props = {
  label?: string
  productSlug?: string | null
  productType?: 'bond' | 'mf' | 'other' | 'general'
  productDisplayName?: string | null
  variant?: 'solid' | 'outline' | 'inverted'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const BANNED = /\b(buy|purchase|order)\b/i

const sanitize = (label: string): string => {
  if (BANNED.test(label)) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[EnquireButton] Rejected forbidden CTA label "${label}"; substituted "Enquire Now".`,
      )
    }
    return 'Enquire Now'
  }
  return label
}

export function EnquireButton({
  label = 'Enquire Now',
  productSlug,
  productType,
  productDisplayName,
  variant = 'solid',
  size = 'md',
  className,
}: Props) {
  const safeLabel = sanitize(label)
  const modal = useEnquiryModal()

  const resolvedProductType = (productType ?? 'general') as
    | 'bond'
    | 'mf'
    | 'other'
    | 'general'

  const trackClick = () =>
    trackEvent('enquire_click', {
      product_type: resolvedProductType,
      product_slug: productSlug ?? null,
      product_name: productDisplayName ?? null,
    })

  if (modal) {
    return (
      <Button
        type="button"
        onClick={() => {
          trackClick()
          modal.openModal({
            type: resolvedProductType,
            slug: productSlug ?? undefined,
            displayName: productDisplayName ?? undefined,
          })
        }}
        variant={variant}
        size={size}
        className={cn(className)}
      >
        {safeLabel}
      </Button>
    )
  }

  // Fallback (provider not mounted, e.g. some SSR contexts): navigate.
  const query = new URLSearchParams()
  if (productSlug) query.set('product', productSlug)
  if (productType) query.set('type', productType)
  const qs = query.toString()
  const href = qs ? `/enquire?${qs}` : '/enquire'

  return (
    <Button
      href={href}
      onClick={trackClick}
      variant={variant}
      size={size}
      className={cn(className)}
    >
      {safeLabel}
    </Button>
  )
}
