import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

type Stat = {
  value?: string | null
  prefix?: string | null
  suffix?: string | null
  label?: string | null
}

export type StatsCountersBlockProps = {
  headline?: string | null
  stats?: Stat[] | null
  layout?: 'grid_2' | 'grid_3' | 'grid_4' | null
}

const COLS: Record<string, string> = {
  grid_2: 'sm:grid-cols-2',
  grid_3: 'sm:grid-cols-3',
  grid_4: 'sm:grid-cols-4',
}

export function StatsCountersBlock(props: StatsCountersBlockProps) {
  const stats = props.stats ?? []
  if (stats.length === 0) return null
  return (
    <Section>
      <Container>
        {props.headline ? (
          <h2 className="text-center text-2xl font-semibold sm:text-3xl">
            {props.headline}
          </h2>
        ) : null}
        <dl
          className={`mt-8 grid grid-cols-1 gap-6 ${
            COLS[props.layout ?? 'grid_3']
          }`}
        >
          {stats.map((s, i) => (
            <div key={i} className="text-center">
              <dt className="text-4xl font-semibold text-primary">
                {s.prefix}
                {s.value}
                {s.suffix}
              </dt>
              {s.label ? (
                <dd className="mt-2 text-sm uppercase tracking-wide text-muted">
                  {s.label}
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  )
}
