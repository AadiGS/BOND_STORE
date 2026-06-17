import { cn } from '@/lib/utils'

type Badge =
  | string
  | number
  | (Record<string, unknown> & {
      id?: string | number
      label?: string
      color?: string
      bgColor?: string
    })

type Props = {
  badges?: Badge[] | null
  className?: string
}

const resolve = (
  b: Badge,
): { id: string | number; label: string; color?: string; bgColor?: string } | null => {
  if (typeof b === 'string' || typeof b === 'number') return null
  return {
    id: b.id ?? '',
    label: (b.label as string) || '',
    color: b.color as string | undefined,
    bgColor: b.bgColor as string | undefined,
  }
}

export function FeaturedBadgeStrip({ badges, className }: Props) {
  if (!badges || badges.length === 0) return null
  const resolved = badges.map(resolve).filter(Boolean)
  if (resolved.length === 0) return null
  return (
    <ul className={cn('flex flex-wrap gap-1', className)}>
      {resolved.map((b) => (
        <li key={String(b!.id)}>
          <span
            className="inline-flex rounded px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider"
            style={{
              background: b!.bgColor ?? 'var(--theme-primary)',
              color: b!.color ?? '#FFFFFF',
            }}
          >
            {b!.label}
          </span>
        </li>
      ))}
    </ul>
  )
}
