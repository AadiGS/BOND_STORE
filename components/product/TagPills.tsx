import { cn } from '@/lib/utils'

type Tag =
  | string
  | number
  | (Record<string, unknown> & {
      id?: string | number
      name?: string
      slug?: string
      textColor?: string
      bgColor?: string
    })

type Props = {
  tags?: Tag[] | null
  className?: string
  max?: number
}

const resolve = (
  t: Tag,
): { id: string | number; name: string; textColor?: string; bgColor?: string } | null => {
  if (typeof t === 'string' || typeof t === 'number') return null
  return {
    id: t.id ?? '',
    name: (t.name as string) || '',
    textColor: t.textColor as string | undefined,
    bgColor: t.bgColor as string | undefined,
  }
}

export function TagPills({ tags, className, max = 4 }: Props) {
  if (!tags || tags.length === 0) return null
  const resolved = tags.map(resolve).filter(Boolean).slice(0, max)
  if (resolved.length === 0) return null
  return (
    <ul className={cn('flex flex-wrap gap-1', className)}>
      {resolved.map((tag) => (
        <li key={String(tag!.id)}>
          <span
            className="inline-flex rounded-full px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide"
            style={{
              background: tag!.bgColor ?? 'var(--theme-primary)',
              color: tag!.textColor ?? '#FFFFFF',
            }}
          >
            {tag!.name}
          </span>
        </li>
      ))}
    </ul>
  )
}
