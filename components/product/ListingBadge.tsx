import { cn } from '@/lib/utils'

type Props = {
  listing?: 'nse' | 'bse' | 'both' | string | null
  className?: string
}

const LABELS: Record<string, string> = {
  nse: 'NSE Listed',
  bse: 'BSE Listed',
  both: 'NSE + BSE Listed',
}

export function ListingBadge({ listing, className }: Props) {
  const label = LABELS[listing ?? ''] ?? null
  if (!label) return null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide text-primary',
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
      {label}
    </span>
  )
}
