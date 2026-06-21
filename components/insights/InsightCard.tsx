import Link from 'next/link'

import {
  type InsightRecord,
  getCategoryLabel,
} from '@/lib/insights-query'
import { formatDay } from '@/lib/format'
import { cn } from '@/lib/utils'

type Media = {
  url?: string | null
  alt?: string | null
}

const resolveImage = (m: unknown): Media | null => {
  if (!m || typeof m !== 'object') return null
  const obj = m as { url?: string; alt?: string; filename?: string }
  if (!obj.url) return null
  return { url: obj.url, alt: obj.alt ?? '' }
}

const resolveAuthor = (a: unknown): { name?: string; photo?: Media | null } | null => {
  if (!a || typeof a !== 'object') return null
  const obj = a as { name?: string; photo?: unknown }
  return { name: obj.name, photo: resolveImage(obj.photo) }
}

const resolveTagSlugs = (tags?: InsightRecord['tags']): { id: string; label: string }[] => {
  if (!Array.isArray(tags)) return []
  return tags
    .map((t) => {
      if (typeof t === 'object' && t) {
        const obj = t as { id?: string | number; name?: string; slug?: string }
        const id = String(obj.id ?? obj.slug ?? '')
        const label = obj.name || obj.slug || ''
        return id && label ? { id, label } : null
      }
      return null
    })
    .filter((v): v is { id: string; label: string } => v !== null)
    .slice(0, 4)
}

// Color hint per category — kept subtle so the cover image stays the lead element.
const CATEGORY_TINT: Record<string, string> = {
  bond_basics: 'bg-blue-100 text-blue-900',
  mutual_funds: 'bg-emerald-100 text-emerald-900',
  tax: 'bg-amber-100 text-amber-900',
  market_news: 'bg-rose-100 text-rose-900',
  regulatory_updates: 'bg-violet-100 text-violet-900',
  investor_education: 'bg-cyan-100 text-cyan-900',
  case_studies: 'bg-orange-100 text-orange-900',
  other: 'bg-slate-100 text-slate-900',
}

type Props = {
  insight: InsightRecord
  className?: string
}

export function InsightCard({ insight, className }: Props) {
  const cover = resolveImage(insight.coverImage)
  const author = resolveAuthor(insight.author)
  const tags = resolveTagSlugs(insight.tags)
  const categoryLabel = getCategoryLabel(insight.category)
  const categoryClass =
    CATEGORY_TINT[insight.category ?? 'other'] ?? CATEGORY_TINT.other

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-background transition hover:-translate-y-0.5 hover:shadow-md',
        className,
      )}
    >
      <Link
        href={`/insights/${insight.slug ?? ''}`}
        className="relative block aspect-video overflow-hidden bg-foreground/[0.04]"
      >
        {cover?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover.url}
            alt={cover.alt ?? insight.title ?? ''}
            loading="lazy"
            className="h-full w-full object-cover transition group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted">
            No cover image
          </div>
        )}
        {categoryLabel ? (
          <span
            className={cn(
              'absolute left-3 top-3 inline-flex rounded-full px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide',
              categoryClass,
            )}
          >
            {categoryLabel}
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[3rem] text-base font-semibold leading-snug text-foreground">
          <Link
            href={`/insights/${insight.slug ?? ''}`}
            className="hover:text-primary"
          >
            {insight.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 min-h-[3.75rem] text-sm text-muted">
          {insight.excerpt ?? ''}
        </p>

        {tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1">
            {tags.map((t) => (
              <span
                key={t.id}
                className="inline-flex rounded-full bg-foreground/[0.05] px-2 py-0.5 text-[0.65rem] text-muted"
              >
                {t.label}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-auto flex items-center gap-3 border-t border-border pt-4 text-xs text-muted">
          {author?.photo?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={author.photo.url}
              alt={author.name ?? ''}
              className="h-7 w-7 rounded-full object-cover"
            />
          ) : author?.name ? (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground/[0.08] text-[0.65rem] font-semibold text-foreground">
              {author.name.slice(0, 1)}
            </span>
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            {author?.name ? (
              <span className="truncate font-medium text-foreground">
                {author.name}
              </span>
            ) : null}
            <span>
              {formatDay(insight.publishedAt as string | Date | null | undefined)}
              {insight.readingTimeMinutes ? (
                <> · {insight.readingTimeMinutes} min read</>
              ) : null}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
