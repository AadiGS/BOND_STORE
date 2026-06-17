import { Star } from 'lucide-react'

import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Card } from '@/components/ui/card'

type Media = { url?: string | null }
type Testimonial = {
  quote?: string | null
  authorName?: string | null
  authorTitle?: string | null
  authorPhoto?: Media | string | null
  rating?: number | null
}

export type TestimonialsBlockProps = {
  headline?: string | null
  subheadline?: string | null
  testimonials?: Testimonial[] | null
  layout?: 'carousel' | 'grid_2' | 'grid_3' | null
}

const COLS: Record<string, string> = {
  grid_2: 'sm:grid-cols-2',
  grid_3: 'sm:grid-cols-3',
  carousel: 'sm:grid-cols-3',
}

const url = (m: Testimonial['authorPhoto']): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

export function TestimonialsBlock(props: TestimonialsBlockProps) {
  const items = (props.testimonials ?? []).filter((t) => t.quote)
  if (items.length === 0) return null

  return (
    <Section>
      <Container>
        {props.headline ? (
          <h2 className="text-2xl font-semibold sm:text-3xl">
            {props.headline}
          </h2>
        ) : null}
        {props.subheadline ? (
          <p className="mt-2 text-muted">{props.subheadline}</p>
        ) : null}
        <div
          className={`mt-6 grid grid-cols-1 gap-4 ${
            COLS[props.layout ?? 'carousel'] ?? COLS.carousel
          }`}
        >
          {items.map((t, i) => {
            const photo = url(t.authorPhoto)
            return (
              <Card key={i}>
                {typeof t.rating === 'number' ? (
                  <div className="mb-3 flex" aria-label={`Rated ${t.rating} of 5`}>
                    {Array.from({ length: 5 }).map((_, ri) => (
                      <Star
                        key={ri}
                        className={`h-4 w-4 ${
                          ri < (t.rating ?? 0)
                            ? 'fill-primary text-primary'
                            : 'text-foreground/20'
                        }`}
                      />
                    ))}
                  </div>
                ) : null}
                <blockquote className="text-sm italic leading-relaxed text-foreground">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-4 flex items-center gap-3">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt={t.authorName ?? ''}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded-full bg-primary/10" />
                  )}
                  <div>
                    {t.authorName ? (
                      <div className="text-sm font-medium text-foreground">
                        {t.authorName}
                      </div>
                    ) : null}
                    {t.authorTitle ? (
                      <div className="text-xs text-muted">{t.authorTitle}</div>
                    ) : null}
                  </div>
                </figcaption>
              </Card>
            )
          })}
        </div>
      </Container>
    </Section>
  )
}
