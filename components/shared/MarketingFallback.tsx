import { CheckCircle2 } from 'lucide-react'

import { EnquireButton } from '@/components/product/EnquireButton'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

type Props = {
  eyebrow?: string
  headline: string
  subheadline?: string
  bullets?: string[]
  enquireType?: 'bond' | 'mf' | 'other' | 'general'
  cta?: string
  footnote?: string
}

/**
 * Used by /mutual-funds, /products, and /pre-ipo when their flag is off and no
 * matching Page record exists. Generic copy only — no product-specific yield
 * or price values (would need indicative context per HR3).
 */
export function MarketingFallback({
  eyebrow,
  headline,
  subheadline,
  bullets,
  enquireType = 'general',
  cta = 'Enquire Now',
  footnote,
}: Props) {
  return (
    <>
      <Section pad="lg" className="border-b border-border bg-foreground/[0.02]">
        <Container size="medium">
          {eyebrow ? (
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">
              {eyebrow}
            </div>
          ) : null}
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{headline}</h1>
          {subheadline ? (
            <p className="mt-3 max-w-2xl text-muted">{subheadline}</p>
          ) : null}
          <div className="mt-6">
            <EnquireButton label={cta} productType={enquireType} size="lg" />
          </div>
        </Container>
      </Section>

      {bullets && bullets.length > 0 ? (
        <Section pad="md">
          <Container size="medium">
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {bullets.map((b, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 rounded-[var(--radius)] border border-border bg-background p-4 text-sm"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {footnote ? (
        <Section pad="md">
          <Container size="medium">
            <p className="text-xs text-muted">{footnote}</p>
          </Container>
        </Section>
      ) : null}
    </>
  )
}
