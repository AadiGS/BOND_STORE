import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { InsightCard } from '@/components/insights/InsightCard'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import { getPayloadClient } from '@/lib/payload'
import {
  INSIGHT_CATEGORIES,
  queryInsights,
  type InsightRecord,
} from '@/lib/insights-query'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Insights | Satyakii Finadvisors',
  description:
    'Investor education, market commentary, and bond / mutual-fund explainers. Indicative information only.',
}

type SearchParams = {
  category?: string | string[]
  tag?: string | string[]
  search?: string | string[]
  page?: string | string[]
}

type Props = {
  searchParams?: Promise<SearchParams>
}

const single = (v?: string | string[]): string | undefined =>
  Array.isArray(v) ? v[0] : v

const multi = (v?: string | string[]): string[] => {
  if (Array.isArray(v)) return v.flatMap((s) => s.split(',')).filter(Boolean)
  if (typeof v === 'string') return v.split(',').filter(Boolean)
  return []
}

type TagRecord = { id: string | number; name?: string; slug?: string }

async function getInsightTags(): Promise<TagRecord[]> {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'tags',
      where: { appliesTo: { in: ['all', 'bonds', 'mutual_funds', 'other_products'] } },
      sort: 'name',
      limit: 100,
      depth: 0,
    })
    return res.docs as unknown as TagRecord[]
  } catch {
    return []
  }
}

const PER_PAGE = 12

export default async function InsightsListingPage({ searchParams }: Props) {
  const settings = await getSiteSettings()
  if (!settings.insightsEnabled) notFound()

  const sp = (await searchParams) ?? {}
  const category = single(sp.category)
  const tagIds = multi(sp.tag)
  const search = single(sp.search) ?? ''
  const pageNum = Math.max(1, Number(single(sp.page) ?? '1') || 1)

  const [{ docs, totalDocs, totalPages, page }, allTags] = await Promise.all([
    queryInsights({ category, tags: tagIds, search, page: pageNum, perPage: PER_PAGE }),
    getInsightTags(),
  ])

  return (
    <Section pad="lg">
      <Container>
        <header className="max-w-3xl">
          <h1 className="text-3xl font-semibold sm:text-4xl">Insights</h1>
          <p className="mt-3 text-muted">
            Plain-language explainers on listed bonds, mutual funds, tax
            treatment, and regulatory updates. All numbers shown are indicative
            and sourced from public filings or our research desk.
          </p>
        </header>

        {/* Filter bar — GET form, no JS needed. */}
        <form
          method="get"
          className="mt-8 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4"
        >
          {/* Row 1: search + category + actions. */}
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <label className="flex flex-1 flex-col gap-1 text-xs">
              <span className="font-medium text-foreground">Search</span>
              <div className="relative">
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  fill="none"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                >
                  <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.5" />
                  <path d="m17 17-3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <input
                  type="search"
                  name="search"
                  defaultValue={search}
                  placeholder="Search by title — e.g. NCD, NPS, capital gains…"
                  className="w-full rounded-[var(--radius)] border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </div>
            </label>

            <label className="flex w-full flex-col gap-1 text-xs md:w-56">
              <span className="font-medium text-foreground">Category</span>
              <select
                name="category"
                defaultValue={category ?? ''}
                className="rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <option value="">All categories</option>
                {INSIGHT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-2 md:pb-px">
              <Button type="submit" size="md">
                Filter
              </Button>
              {category || tagIds.length || search ? (
                <Button href="/insights" variant="ghost" size="sm">
                  Reset
                </Button>
              ) : null}
            </div>
          </div>

          {/* Row 2: tag chips — checkboxes styled as toggle pills. */}
          {allTags.length > 0 ? (
            <div className="mt-4 border-t border-border/60 pt-3">
              <div className="text-[0.7rem] font-medium uppercase tracking-wide text-muted">
                Tags
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {allTags.map((t) => {
                  const id = String(t.id)
                  const checked = tagIds.includes(id)
                  return (
                    <label
                      key={id}
                      className={`group inline-flex cursor-pointer select-none items-center rounded-full border px-3 py-1 text-xs transition ${
                        checked
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-background text-foreground hover:border-primary/40 hover:bg-foreground/[0.04]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        name="tag"
                        value={id}
                        defaultChecked={checked}
                        className="sr-only"
                      />
                      {t.name ?? t.slug}
                    </label>
                  )
                })}
              </div>
            </div>
          ) : null}
        </form>

        <div className="mt-6 text-xs text-muted">
          {totalDocs} {totalDocs === 1 ? 'insight' : 'insights'} found
          {category || tagIds.length || search ? ' (filtered)' : ''}
        </div>

        {docs.length === 0 ? (
          <div className="mt-10 rounded-[var(--radius)] border border-dashed border-border p-10 text-center text-sm text-muted">
            No insights match your filters. Try clearing one of them, or{' '}
            <Link href="/insights" className="underline hover:text-primary">
              reset
            </Link>
            .
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {docs.map((d: InsightRecord) => (
              <InsightCard key={String(d.id ?? d.slug)} insight={d} />
            ))}
          </div>
        )}

        {totalPages > 1 ? (
          <nav className="mt-10 flex items-center justify-center gap-2 text-sm">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
              const params = new URLSearchParams()
              if (category) params.set('category', category)
              tagIds.forEach((t) => params.append('tag', t))
              if (search) params.set('search', search)
              if (p > 1) params.set('page', String(p))
              const href = `/insights${params.toString() ? `?${params.toString()}` : ''}`
              const isCurrent = p === page
              return (
                <Link
                  key={p}
                  href={href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={
                    isCurrent
                      ? 'rounded-[var(--radius)] border border-primary bg-primary px-3 py-1.5 text-white'
                      : 'rounded-[var(--radius)] border border-border px-3 py-1.5 text-foreground hover:bg-foreground/[0.04]'
                  }
                >
                  {p}
                </Link>
              )
            })}
          </nav>
        ) : null}
      </Container>
    </Section>
  )
}
