import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BondCard } from '@/components/product/BondCard'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { getCompliance, queryBonds } from '@/lib/bonds-query'

export const metadata: Metadata = {
  title: 'Bond Card Sandbox',
  robots: { index: false, follow: false },
}

/**
 * Visual QA route for BondCard variants. DELETE AT END OF PHASE 11.
 * Disabled in production builds.
 */
export default async function BondCardSandbox() {
  if (process.env.NODE_ENV === 'production') notFound()

  const [{ docs }, compliance] = await Promise.all([
    queryBonds({ perPage: 3, sort: 'featured' }),
    getCompliance(),
  ])

  if (docs.length === 0) {
    return (
      <Section>
        <Container>
          <p className="text-sm text-muted">
            No bonds seeded. Run <code>pnpm seed:bonds</code> first.
          </p>
        </Container>
      </Section>
    )
  }

  return (
    <>
      <Section pad="md">
        <Container>
          <h1 className="text-2xl font-semibold">BondCard sandbox</h1>
          <p className="mt-1 text-sm text-muted">
            Three rendered variants for visual QA. This route is dev-only.
          </p>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
            Variant: listing
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {docs.map((b) => (
              <BondCard
                key={String(b.id)}
                bond={b}
                compliance={
                  compliance as Parameters<typeof BondCard>[0]['compliance']
                }
                variant="listing"
              />
            ))}
          </div>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
            Variant: featured (same component, narrower context)
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {docs.slice(0, 2).map((b) => (
              <BondCard
                key={String(b.id)}
                bond={b}
                compliance={
                  compliance as Parameters<typeof BondCard>[0]['compliance']
                }
                variant="featured"
              />
            ))}
          </div>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
            Variant: detail-hero
          </h2>
          <div className="mt-3">
            <BondCard
              bond={docs[0]!}
              compliance={
                compliance as Parameters<typeof BondCard>[0]['compliance']
              }
              variant="detail-hero"
            />
          </div>
        </Container>
      </Section>
    </>
  )
}
