import type { Metadata } from 'next'
import Link from 'next/link'

import { BondCard } from '@/components/product/BondCard'
import { BondsFeaturedTagSections } from '@/components/product/BondsFeaturedTagSections'
import { BondsFilterSidebar } from '@/components/product/BondsFilterSidebar'
import { BondsToolbar } from '@/components/product/BondsToolbar'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { getCompliance, queryBonds, type BondsQuery } from '@/lib/bonds-query'

export const metadata: Metadata = {
  title: 'Bonds & NCDs | Satyakii Finadvisors',
  description:
    'Browse listed corporate bonds and NCDs on NSE and BSE. Indicative yields, ratings, and tenures sourced as of the previous trading day.',
}

const parseCsv = (v: string | undefined): string[] =>
  v ? v.split(',').filter(Boolean) : []

const parseNum = (v: string | undefined): number | undefined => {
  if (!v) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

const buildQuery = (
  sp: Record<string, string | string[] | undefined>,
): BondsQuery => {
  const get = (key: string): string | undefined => {
    const v = sp[key]
    return Array.isArray(v) ? v[0] : v
  }
  return {
    search: get('search'),
    issuerType: parseCsv(get('issuerType')),
    bondCategory: parseCsv(get('bondCategory')),
    ratingTier: parseCsv(get('ratingTier')),
    ytmMin: parseNum(get('ytmMin')),
    ytmMax: parseNum(get('ytmMax')),
    tenure: parseCsv(get('tenure')),
    payoutFrequency: parseCsv(get('payoutFrequency')),
    minInvestmentMax: parseNum(get('minInvestmentMax')),
    taxStatus: parseCsv(get('taxStatus')),
    security: parseCsv(get('security')),
    listing: parseCsv(get('listing')),
    sort: get('sort'),
    page: parseNum(get('page')) ?? 1,
  }
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function BondsListingPage({ searchParams }: Props) {
  const sp = await searchParams
  const query = buildQuery(sp)
  const [{ docs, totalDocs, totalPages, page }, compliance] = await Promise.all([
    queryBonds(query),
    getCompliance(),
  ])

  const buildPageHref = (target: number): string => {
    const next = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) {
      if (typeof v === 'string') next.set(k, v)
    }
    if (target > 1) next.set('page', String(target))
    else next.delete('page')
    const qs = next.toString()
    return qs ? `/bonds?${qs}` : '/bonds'
  }

  return (
    <>
      <Section pad="sm" className="border-b border-border bg-foreground/[0.02]">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">
              Home
            </Link>{' '}
            / Bonds
          </nav>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            Bonds & NCDs
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Curated listed corporate bonds on NSE and BSE. All yields and prices
            are indicative, sourced as of the previous trading day and subject
            to change.
          </p>
        </Container>
      </Section>

      <BondsFeaturedTagSections />

      <Section pad="md">
        <Container>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_1fr]">
            <BondsFilterSidebar />
            <div>
              <BondsToolbar resultCount={totalDocs} />

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {docs.length === 0 ? (
                  <div className="col-span-full rounded-[var(--radius)] border border-dashed border-border bg-foreground/[0.02] p-12 text-center">
                    <p className="text-sm text-muted">
                      No bonds match your filters.
                    </p>
                    <div className="mt-4">
                      <Link
                        href="/bonds"
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Clear filters
                      </Link>
                    </div>
                  </div>
                ) : (
                  docs.map((bond) => (
                    <BondCard
                      key={String(bond.id)}
                      bond={bond}
                      compliance={
                        compliance as Parameters<typeof BondCard>[0]['compliance']
                      }
                    />
                  ))
                )}
              </div>

              {totalPages > 1 ? (
                <nav
                  className="mt-8 flex items-center justify-center gap-2"
                  aria-label="Pagination"
                >
                  {Array.from({ length: totalPages }).map((_, i) => {
                    const p = i + 1
                    const isCurrent = p === page
                    return (
                      <Link
                        key={p}
                        href={buildPageHref(p)}
                        className={
                          isCurrent
                            ? 'rounded border border-primary bg-primary px-3 py-1 text-sm text-white'
                            : 'rounded border border-border px-3 py-1 text-sm text-foreground hover:border-primary hover:text-primary'
                        }
                      >
                        {p}
                      </Link>
                    )
                  })}
                </nav>
              ) : null}
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
