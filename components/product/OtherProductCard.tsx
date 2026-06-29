import { AlertCircle } from 'lucide-react'
import Link from 'next/link'

import { cn } from '@/lib/utils'

import { EnquireButton } from './EnquireButton'
import { TagPills } from './TagPills'

type Media = { url?: string | null; alt?: string | null }

type ImportantNote = {
  text?: string
  severity?: 'info' | 'warning' | 'critical'
}

type KeyFact = {
  label?: string
  value?: string
  sortOrder?: number
}

type Provider = {
  providerName?: string
  providerLogo?: Media | string
  providerType?: string
}

type Product = Record<string, unknown> & {
  id?: string | number
  slug?: string
  title?: string
  productCategory?: string
  provider?: Provider
  shortPitch?: string
  keyFacts?: KeyFact[]
  importantNotes?: ImportantNote[]
  ctaLabel?: string
  ctaLink?: string
  tags?: unknown[]
  cardImage?: Media | string
}

type Props = {
  product: Product
  variant?: 'listing' | 'featured' | 'detail-hero'
  className?: string
}

const url = (m: Media | string | undefined): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

// Identity helper kept for backwards-compatibility — HR3 only requires the
// "indicative" marker on bond / MF price fields; the small pill on
// IndicativeValue already handles those. Other-product fact rows render
// the value as-is.
const enforceIndicative = (s: string | undefined): string => s ?? ''

const NOTE_TONE: Record<string, string> = {
  info: 'bg-blue-50 text-blue-700',
  warning: 'bg-amber-50 text-amber-700',
  critical: 'bg-red-50 text-red-700',
}

export function OtherProductCard({
  product,
  variant = 'listing',
  className,
}: Props) {
  const providerLogo = url(product.provider?.providerLogo)
  const providerName = product.provider?.providerName ?? '—'
  const isHero = variant === 'detail-hero'
  const detailHref = product.slug ? `/products/${product.slug}` : undefined
  const headlineCls = cn(
    'mt-0.5 block font-semibold leading-snug text-foreground',
    isHero ? 'text-2xl' : 'line-clamp-2 text-base',
    detailHref ? 'hover:text-primary' : '',
  )
  const topFacts = (product.keyFacts ?? [])
    .slice()
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100))
    .slice(0, 4)
  const notes = product.importantNotes ?? []
  const noteCount = notes.length
  const highestSev = notes.find((n) => n.severity === 'critical')
    ? 'critical'
    : notes.find((n) => n.severity === 'warning')
      ? 'warning'
      : 'info'

  return (
    <article
      className={cn(
        'rounded-[var(--radius)] border border-border bg-background',
        isHero ? 'p-6 sm:p-8 shadow-sm' : 'p-5',
        className,
      )}
      data-variant={variant}
    >
      <div className="flex items-start gap-3">
        {providerLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={providerLogo}
            alt={providerName}
            className="h-10 w-10 flex-shrink-0 rounded border border-border object-contain"
          />
        ) : (
          <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded bg-primary/10 text-xs font-semibold text-primary">
            {providerName.slice(0, 2).toUpperCase() || 'PR'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted">{providerName}</div>
          {detailHref ? (
            <Link href={detailHref} className={headlineCls}>
              {product.title ?? '—'}
            </Link>
          ) : (
            <div className={headlineCls}>{product.title ?? '—'}</div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <TagPills tags={product.tags as never} />
      </div>

      {product.shortPitch ? (
        <p className="mt-3 line-clamp-2 text-sm text-muted">
          {product.shortPitch}
        </p>
      ) : null}

      {topFacts.length > 0 ? (
        <dl className="mt-4 grid grid-cols-1 gap-2 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-3 sm:grid-cols-2">
          {topFacts.map((fact, i) => (
            <div key={i}>
              <dt className="text-[0.6rem] uppercase tracking-wider text-muted">
                {fact.label}
              </dt>
              <dd className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
                {enforceIndicative(fact.value)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {noteCount > 0 ? (
        <div
          className={cn(
            'mt-3 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.7rem] font-medium',
            NOTE_TONE[highestSev] ?? NOTE_TONE.info,
          )}
        >
          <AlertCircle className="h-3 w-3" />
          {noteCount} important note{noteCount === 1 ? '' : 's'}
        </div>
      ) : null}

      <div className="mt-4">
        <EnquireButton
          label={product.ctaLabel || 'Enquire Now'}
          productSlug={product.slug}
          productType="other"
        />
      </div>
    </article>
  )
}
