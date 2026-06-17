import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = {
  label?: string
  productSlug?: string | null
  productType?: 'bond' | 'mf' | 'other'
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
  variant = 'solid',
  size = 'md',
  className,
}: Props) {
  const safeLabel = sanitize(label)
  const query = new URLSearchParams()
  if (productSlug) query.set('product', productSlug)
  if (productType) query.set('type', productType)
  const qs = query.toString()
  const href = qs ? `/enquire?${qs}` : '/enquire'
  return (
    <Button
      href={href}
      variant={variant}
      size={size}
      className={cn(className)}
    >
      {safeLabel}
    </Button>
  )
}
