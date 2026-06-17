import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

export type FeaturedByIDBlockProps = {
  headline?: string | null
  subheadline?: string | null
  bonds?: unknown[] | null
  mutualFunds?: unknown[] | null
  otherProducts?: unknown[] | null
}

export function FeaturedByIDBlock(props: FeaturedByIDBlockProps) {
  const counts = {
    bonds: props.bonds?.length ?? 0,
    mfs: props.mutualFunds?.length ?? 0,
    others: props.otherProducts?.length ?? 0,
  }
  const total = counts.bonds + counts.mfs + counts.others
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
          Product cards coming in Phase 8. Hand-picked: {total} item
          {total === 1 ? '' : 's'} (
          {counts.bonds} bonds, {counts.mfs} MFs, {counts.others} other).
        </div>
      </Container>
    </Section>
  )
}
