import { cn } from '@/lib/utils'

import {
  OUTLOOK_DOT,
  OUTLOOK_LABEL,
  type Outlook,
  ratingTier,
  TIER_CLASSES,
} from './CreditTierColors'

type Props = {
  rating?: string | null
  agency?: string | null
  outlook?: Outlook
  className?: string
}

const formatAgency = (a?: string | null): string => {
  if (!a) return ''
  return a.toUpperCase().replace(/_/g, ' ')
}

/**
 * Renders "{AGENCY} {RATING}" with a tier-colored pill and an optional outlook
 * dot. e.g. "CRISIL AA · Stable".
 */
export function RatingBadge({ rating, agency, outlook, className }: Props) {
  if (!rating) return null
  const tier = ratingTier(rating)
  const a = formatAgency(agency)
  const ratingOnly = rating.split('/')[0]?.trim() ?? rating
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide',
        TIER_CLASSES[tier],
        className,
      )}
      title={rating}
    >
      {a ? <span className="opacity-70">{a}</span> : null}
      <span>{ratingOnly}</span>
      {outlook ? (
        <>
          <span className={cn('h-1.5 w-1.5 rounded-full', OUTLOOK_DOT[outlook])} />
          <span className="opacity-70">{OUTLOOK_LABEL[outlook]}</span>
        </>
      ) : null}
    </span>
  )
}
