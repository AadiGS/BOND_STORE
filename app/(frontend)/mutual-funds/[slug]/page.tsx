import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, Download } from 'lucide-react'

import { BondDetailTabs } from '@/components/product/BondDetailTabs'
import { EnquireButton } from '@/components/product/EnquireButton'
import { MFCard } from '@/components/product/MFCard'
import { JsonLd } from '@/components/seo/JsonLd'
import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import { getCompliance } from '@/lib/bonds-query'
import { formatINR, formatPct } from '@/lib/format'
import {
  getAllMFSlugs,
  getMFBySlug,
  getStandardMFDisclaimer,
  queryMFs,
} from '@/lib/mfs-query'
import { getSiteSettings } from '@/lib/site-settings'
import { mutualFundJsonLd } from '@/lib/structured-data'

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const mf = await getMFBySlug(slug)
  if (!mf) return {}
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? ''
  return {
    title: (mf.metaTitle as string) || (mf.schemeName as string),
    description: mf.metaDescription as string | undefined,
    alternates: { canonical: `${siteUrl}/mutual-funds/${slug}` },
  }
}

export async function generateStaticParams() {
  const settings = await getSiteSettings()
  if (!settings.mutualFundsListingEnabled) return []
  const slugs = await getAllMFSlugs()
  return slugs.map((slug) => ({ slug }))
}

const SEVERITY: Record<string, { dot: string; label: string }> = {
  low: { dot: 'bg-blue-500', label: 'Low' },
  medium: { dot: 'bg-amber-500', label: 'Medium' },
  high: { dot: 'bg-red-500', label: 'High' },
}

export default async function MFDetailPage({ params }: Params) {
  const settings = await getSiteSettings()
  if (!settings.mutualFundsListingEnabled) notFound()

  const { slug } = await params
  const mf = await getMFBySlug(slug)
  if (!mf) notFound()

  const [compliance, mfDisclaimer] = await Promise.all([
    getCompliance(),
    getStandardMFDisclaimer(),
  ])

  type AMCObj = Record<string, unknown> & {
    name?: string
    shortName?: string
    overview?: unknown
  }
  const amc = (typeof mf.amc === 'object' ? mf.amc : null) as AMCObj | null

  // Similar MFs by category
  const { docs: similar } = await queryMFs({
    category: mf.category ? [mf.category as string] : [],
    perPage: 6,
  })
  const similarFiltered = similar.filter((m) => m.id !== mf.id).slice(0, 3)

  const attachments =
    (mf.attachments as Array<{
      file?: { url?: string } | string
      label?: string
    }>) ?? []
  const factsheet = attachments.find((a) =>
    /factsheet|sid|kim/i.test(a.label ?? ''),
  )

  const overviewContent = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {mf.shortPitch ? (
          <p className="text-lg text-foreground">{mf.shortPitch as string}</p>
        ) : null}
        {Array.isArray(mf.whyInvest) && mf.whyInvest.length > 0 ? (
          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
              Why investors choose this fund
            </h3>
            <ul className="mt-3 space-y-2">
              {(mf.whyInvest as Array<{ text?: string }>).map((w, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                  <span>{w.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {mf.description ? (
          <div className="mt-6">
            <RichTextRenderer content={mf.description} />
          </div>
        ) : null}
      </div>
      <aside>
        <dl className="space-y-3 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-sm">
          {mf.benchmarkIndex ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Benchmark</dt>
              <dd className="font-medium">{mf.benchmarkIndex as string}</dd>
            </div>
          ) : null}
          {mf.minSIPAmount ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Min SIP</dt>
              <dd className="font-medium">₹{formatINR(mf.minSIPAmount as number)}</dd>
            </div>
          ) : null}
          {mf.minLumpsumAmount ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Min Lumpsum</dt>
              <dd className="font-medium">₹{formatINR(mf.minLumpsumAmount as number)}</dd>
            </div>
          ) : null}
          {mf.exitLoad ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Exit Load</dt>
              <dd className="font-medium">{mf.exitLoad as string}</dd>
            </div>
          ) : null}
        </dl>
      </aside>
    </div>
  )

  const performanceContent = (
    <div>
      <p className="text-xs text-muted">
        All return figures are indicative and historical. Past performance is
        not indicative of future returns.
      </p>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
            <th className="py-2">Period</th>
            <th className="py-2">Return</th>
          </tr>
        </thead>
        <tbody>
          {[
            { label: '1 Year', v: mf.returns1Y as number | undefined },
            { label: '3 Year CAGR', v: mf.returns3Y as number | undefined },
            { label: '5 Year CAGR', v: mf.returns5Y as number | undefined },
            { label: 'Since Inception', v: mf.returnsSinceInception as number | undefined },
          ].map((row) => (
            <tr key={row.label} className="border-b border-border">
              <td className="py-2 font-medium">{row.label}</td>
              <td className="py-2 tabular-nums">
                {row.v != null ? `${formatPct(row.v, 2)}%` : '—'}{' '}
                <span className="text-xs text-muted">(indicative)</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const portfolioContent = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {Array.isArray(mf.topHoldings) && mf.topHoldings.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">Top Holdings</h3>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
                <th className="py-2">Instrument</th>
                <th className="py-2">Allocation</th>
              </tr>
            </thead>
            <tbody>
              {(mf.topHoldings as Array<{ instrumentName?: string; allocation?: number; sector?: string }>).map(
                (h, i) => (
                  <tr key={i} className="border-b border-border">
                    <td className="py-2">
                      <div className="font-medium">{h.instrumentName}</div>
                      {h.sector ? (
                        <div className="text-xs text-muted">{h.sector}</div>
                      ) : null}
                    </td>
                    <td className="py-2 tabular-nums">{h.allocation != null ? `${formatPct(h.allocation, 1)}%` : '—'}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      {Array.isArray(mf.portfolioHighlights) && mf.portfolioHighlights.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">Highlights</h3>
          <dl className="mt-3 space-y-3 text-sm">
            {(mf.portfolioHighlights as Array<{ label?: string; value?: string }>).map((h, i) => (
              <div key={i} className="border-b border-border pb-2">
                <dt className="text-xs uppercase tracking-wider text-muted">{h.label}</dt>
                <dd className="font-medium">{h.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  )

  const managersContent =
    Array.isArray(mf.fundManagers) && mf.fundManagers.length > 0 ? (
      <ul className="space-y-4">
        {(mf.fundManagers as Array<{ name?: string; tenureInThisFund?: string; experience?: string }>).map(
          (m, i) => (
            <li key={i} className="rounded-[var(--radius)] border border-border p-4">
              <div className="font-semibold">{m.name}</div>
              {m.tenureInThisFund ? (
                <div className="mt-1 text-xs text-muted">{m.tenureInThisFund}</div>
              ) : null}
              {m.experience ? (
                <p className="mt-2 text-sm text-muted">{m.experience}</p>
              ) : null}
            </li>
          ),
        )}
      </ul>
    ) : (
      <p className="text-sm text-muted">No fund manager details available.</p>
    )

  const risksContent = (
    <div>
      <div className="flex items-start gap-3 rounded-[var(--radius)] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
        <p>
          Mutual fund investments are subject to market risks. Read all
          scheme-related documents carefully. NAV and returns shown are
          indicative and based on historical data.
        </p>
      </div>
      {Array.isArray(mf.risks) && mf.risks.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {(mf.risks as Array<{ text?: string; severity?: string }>).map((r, i) => {
            const sev = SEVERITY[r.severity ?? 'medium'] ?? SEVERITY.medium!
            return (
              <li key={i} className="flex items-start gap-3 rounded-[var(--radius)] border border-border p-3 text-sm">
                <span className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${sev.dot}`} aria-label={sev.label} />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted">{sev.label} risk</div>
                  <div>{r.text}</div>
                </div>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )

  const faqsContent =
    Array.isArray(mf.mfFAQs) && mf.mfFAQs.length > 0 ? (
      <div className="space-y-4">
        {(mf.mfFAQs as Array<{ question?: string; answer?: unknown }>).map((f, i) => (
          <div key={i}>
            <h4 className="text-sm font-semibold">{f.question}</h4>
            <div className="mt-1 text-sm text-muted">
              <RichTextRenderer content={f.answer} />
            </div>
          </div>
        ))}
      </div>
    ) : (
      <p className="text-sm text-muted">No FAQs yet.</p>
    )

  const documentsContent =
    attachments.length > 0 ? (
      <ul className="divide-y divide-border rounded-[var(--radius)] border border-border">
        {attachments.map((a, i) => {
          const url = typeof a.file === 'string' ? null : a.file?.url
          return (
            <li key={i} className="flex items-center justify-between p-4 text-sm">
              <span>{a.label}</span>
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              ) : (
                <span className="text-xs text-muted">No file</span>
              )}
            </li>
          )
        })}
      </ul>
    ) : (
      <p className="text-sm text-muted">No documents attached.</p>
    )

  return (
    <>
      <JsonLd data={mutualFundJsonLd(mf)} />
      <Section pad="sm" className="border-b border-border bg-foreground/[0.02]">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> /{' '}
            <Link href="/mutual-funds" className="hover:text-primary">Mutual Funds</Link> /{' '}
            {amc?.name as string | undefined} / {mf.schemeName as string}
          </nav>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <MFCard
            mf={mf}
            compliance={compliance as never}
            variant="detail-hero"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <EnquireButton productSlug={mf.slug as string} productType="mf" />
            {factsheet ? (
              <Button
                variant="outline"
                href={typeof factsheet.file === 'object' ? (factsheet.file?.url ?? '#') : '#'}
                newTab
              >
                <Download className="h-4 w-4" />
                Download Factsheet
              </Button>
            ) : null}
          </div>
        </Container>
      </Section>

      <Section pad="sm">
        <Container>
          <BondDetailTabs
            tabs={[
              { id: 'overview', label: 'Overview', content: overviewContent },
              { id: 'performance', label: 'Performance', content: performanceContent },
              { id: 'portfolio', label: 'Portfolio', content: portfolioContent },
              { id: 'managers', label: 'Fund Managers', content: managersContent },
              { id: 'risks', label: 'Risks', content: risksContent },
              { id: 'faqs', label: 'FAQs', content: faqsContent },
              { id: 'documents', label: 'Documents', content: documentsContent },
            ]}
          />
        </Container>
      </Section>

      {similarFiltered.length > 0 ? (
        <Section pad="md" className="bg-foreground/[0.02]">
          <Container>
            <h2 className="text-2xl font-semibold">Similar funds</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {similarFiltered.map((m) => (
                <MFCard key={String(m.id)} mf={m} compliance={compliance as never} />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}

      <Section pad="md">
        <Container size="medium">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Standard mutual fund disclaimer
          </h3>
          <div className="mt-2 text-sm text-muted">
            {mfDisclaimer ? (
              <RichTextRenderer content={mfDisclaimer} />
            ) : (
              <p>
                Mutual fund investments are subject to market risks. Read all
                scheme-related documents carefully.
              </p>
            )}
          </div>
        </Container>
      </Section>
    </>
  )
}
