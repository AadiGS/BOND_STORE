/**
 * Map credit rating prefixes to tier styling.
 * Returns a Tailwind class combination for bg + text + border.
 */

export type CreditTier = 'aaa' | 'aa' | 'a' | 'bbb' | 'bb_or_lower' | 'unknown'

export const ratingTier = (rating?: string | null): CreditTier => {
  if (!rating) return 'unknown'
  const r = rating.trim().toUpperCase()
  if (r.startsWith('AAA')) return 'aaa'
  if (r.startsWith('AA')) return 'aa'
  if (r.startsWith('A')) return 'a'
  if (r.startsWith('BBB')) return 'bbb'
  if (r.startsWith('BB') || r.startsWith('B') || r.startsWith('C') || r.startsWith('D')) {
    return 'bb_or_lower'
  }
  return 'unknown'
}

export const TIER_CLASSES: Record<CreditTier, string> = {
  aaa: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  aa: 'bg-blue-50 text-blue-700 border-blue-200',
  a: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  bbb: 'bg-amber-50 text-amber-700 border-amber-200',
  bb_or_lower: 'bg-red-50 text-red-700 border-red-200',
  unknown: 'bg-foreground/5 text-muted border-border',
}

export type Outlook =
  | 'stable'
  | 'positive'
  | 'negative'
  | 'rating_watch'
  | null
  | undefined

export const OUTLOOK_LABEL: Record<Exclude<Outlook, null | undefined>, string> = {
  stable: 'Stable',
  positive: 'Positive',
  negative: 'Negative',
  rating_watch: 'Rating Watch',
}

export const OUTLOOK_DOT: Record<Exclude<Outlook, null | undefined>, string> = {
  stable: 'bg-emerald-500',
  positive: 'bg-blue-500',
  negative: 'bg-red-500',
  rating_watch: 'bg-amber-500',
}
