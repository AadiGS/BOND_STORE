import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

export type FeaturedByTagBlockProps = {
  headline?: string | null
  subheadline?: string | null
  sourceCollection?: string | null
}

export function FeaturedByTagBlock(props: FeaturedByTagBlockProps) {
  return (
    <Section>
      <Container>
        {props.headline ? (
          <h2 className="text-2xl sm:text-3xl font-semibold">
            {props.headline}
          </h2>
        ) : null}
        {props.subheadline ? (
          <p className="mt-2 text-muted">{props.subheadline}</p>
        ) : null}
        <div className="mt-6 rounded-[var(--radius)] border border-dashed border-border bg-foreground/[0.02] p-8 text-center text-sm text-muted">
          Product cards coming in Phase 8.
          {props.sourceCollection ? (
            <span> Source: {props.sourceCollection}.</span>
          ) : null}
        </div>
      </Container>
    </Section>
  )
}
