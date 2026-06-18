import type { Metadata } from 'next'
import Link from 'next/link'

import { MFCard } from '@/components/product/MFCard'
import { MFsFilterSidebar } from '@/components/product/MFsFilterSidebar'
import { MFsToolbar } from '@/components/product/MFsToolbar'
import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { Container } from '@/components/shared/Container'
import { MarketingFallback } from '@/components/shared/MarketingFallback'
import { Section } from '@/components/shared/Section'
import { getCompliance } from '@/lib/bonds-query'
import {
  getAllAMCs,
  queryMFs,
  type MFsQuery,
} from '@/lib/mfs-query'
import { getPageBySlug } from '@/lib/pages'
import { getSiteSettings } from '@/lib/site-settings'

// Always SSR — admin edits to the `mutual-funds` Page show up without a redeploy.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mutual Funds | Satyakii Finadvisors',
  description:
    'Browse curated mutual fund schemes. NAV, returns and AUM shown are indicative and historical — past performance is not indicative of future returns.',
}

const parseCsv = (v: string | undefined): string[] =>
  v ? v.split(',').filter(Boolean) : []

const parseNum = (v: string | undefined): number | undefined => {
  if (!v) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

const buildQuery = (sp: Record<string, string | string[] | undefined>): MFsQuery => {
  const get = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined
  return {
    search: get('search'),
    category: parseCsv(get('category')),
    amc: parseCsv(get('amc')),
    planType: parseCsv(get('planType')),
    optionType: parseCsv(get('optionType')),
    riskometer: parseCsv(get('riskometer')),
    returns3YMin: parseNum(get('returns3YMin')),
    returns3YMax: parseNum(get('returns3YMax')),
    sipBucket: parseCsv(get('sipBucket')),
    status: parseCsv(get('status')),
    sort: get('sort'),
    page: parseNum(get('page')) ?? 1,
  }
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function MutualFundsListingPage({ searchParams }: Props) {
  const sp = await searchParams
  const settings = await getSiteSettings()

  // Catalog disabled → marketing page OR static fallback
  if (!settings.mutualFundsListingEnabled) {
    const marketingPage = await getPageBySlug('mutual-funds')
    if (marketingPage?.layout && marketingPage.layout.length > 0) {
      return <BlockRenderer layout={marketingPage.layout} />
    }
    return (
      <MarketingFallback
        eyebrow="Mutual Funds"
        headline="Mutual Funds with Satyakii"
        subheadline="We help you choose mutual fund schemes from leading AMCs for SIP and lumpsum investing. Personalised guidance for first-time investors and seasoned portfolios."
        bullets={[
          'Direct plans wherever available — lower expense ratios.',
          'Schemes from 25+ AMCs covering equity, hybrid, and debt.',
          'Goal-aligned advice, not commission-driven recommendations.',
          'Offline transaction support through our partner platform.',
        ]}
        enquireType="mf"
        footnote="Returns shown elsewhere on the site, when present, are indicative and historical. Mutual fund investments are subject to market risks."
      />
    )
  }

  // Catalog enabled → listing
  const query = buildQuery(sp)
  const [{ docs, totalDocs, totalPages, page }, compliance, amcs] =
    await Promise.all([queryMFs(query), getCompliance(), getAllAMCs()])

  const buildPageHref = (target: number): string => {
    const next = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) {
      if (typeof v === 'string') next.set(k, v)
    }
    if (target > 1) next.set('page', String(target))
    else next.delete('page')
    const qs = next.toString()
    return qs ? `/mutual-funds?${qs}` : '/mutual-funds'
  }

  return (
    <>
      <Section pad="sm" className="border-b border-border bg-foreground/[0.02]">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> / Mutual Funds
          </nav>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Mutual Funds</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            NAV, returns, AUM and expense ratios shown are indicative and
            historical. Past performance is not indicative of future returns.
          </p>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_1fr]">
            <MFsFilterSidebar amcs={amcs} />
            <div>
              <MFsToolbar resultCount={totalDocs} />
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {docs.length === 0 ? (
                  <div className="col-span-full rounded-[var(--radius)] border border-dashed border-border bg-foreground/[0.02] p-12 text-center">
                    <p className="text-sm text-muted">
                      No mutual funds match your filters.
                    </p>
                    <div className="mt-4">
                      <Link
                        href="/mutual-funds"
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Clear filters
                      </Link>
                    </div>
                  </div>
                ) : (
                  docs.map((mf) => (
                    <MFCard
                      key={String(mf.id)}
                      mf={mf}
                      compliance={compliance as never}
                    />
                  ))
                )}
              </div>

              {totalPages > 1 ? (
                <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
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
