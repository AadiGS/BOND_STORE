import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, Download } from 'lucide-react'

import { BondCard } from '@/components/product/BondCard'
import { BondCashflowSchedule } from '@/components/product/BondCashflowSchedule'
import { BondDetailTabs } from '@/components/product/BondDetailTabs'
import { EnquireButton } from '@/components/product/EnquireButton'
import { AddToCompareButton } from '@/components/product/AddToCompareButton'
import { JsonLd } from '@/components/seo/JsonLd'
import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import {
  getAllBondSlugs,
  getBondBySlug,
  getCompliance,
  queryBonds,
} from '@/lib/bonds-query'
import { getPayloadClient } from '@/lib/payload'
import { buildBondCashflowView } from '@/lib/cashflow-view'
import {
  compoundingLabel,
  formatDay,
  formatINR,
  formatPct,
  payoutLabel,
} from '@/lib/format'
import { bondJsonLd } from '@/lib/structured-data'

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const bond = await getBondBySlug(slug)
  if (!bond) return {}
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? ''
  return {
    title: (bond.metaTitle as string) || (bond.displayName as string),
    description: bond.metaDescription as string | undefined,
    alternates: { canonical: `${siteUrl}/bonds/${slug}` },
  }
}

export async function generateStaticParams() {
  const slugs = await getAllBondSlugs()
  return slugs.map((slug) => ({ slug }))
}

const SEVERITY: Record<string, { dot: string; label: string }> = {
  low: { dot: 'bg-blue-500', label: 'Low' },
  medium: { dot: 'bg-amber-500', label: 'Medium' },
  high: { dot: 'bg-red-500', label: 'High' },
}

async function getStandardBondDisclaimer() {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({ slug: 'legal-blocks' })) as {
      standardBondDisclaimer?: unknown
    }
    return lb.standardBondDisclaimer
  } catch {
    return null
  }
}

async function getSimilarBonds(currentIsin: string, issuerType?: string) {
  if (!issuerType) return []
  const { docs } = await queryBonds({
    issuerType: [issuerType],
    sort: 'featured',
    perPage: 6,
  })
  return docs.filter((d) => d.isin !== currentIsin).slice(0, 4)
}

export default async function BondDetailPage({ params }: Params) {
  const { slug } = await params
  const bond = await getBondBySlug(slug)
  if (!bond) notFound()

  // Cashflow schedule view model — built entirely from the shared Cashflow
  // Generator (via lib/cashflow-view). No schedule/financial math on this page.
  const cashflowView = buildBondCashflowView(bond)

  const [compliance, disclaimer] = await Promise.all([
    getCompliance(),
    getStandardBondDisclaimer(),
  ])

  type IssuerObj = Record<string, unknown> & { issuerType?: string; name?: string; id?: string | number }
  const issuer = (typeof bond.issuer === 'object' ? bond.issuer : null) as
    | IssuerObj
    | null
  const issuerType = issuer?.issuerType
  const similar = await getSimilarBonds(bond.isin as string, issuerType)

  const attachments =
    (bond.attachments as Array<{
      file?: { url?: string } | string
      label?: string
    }>) ?? []
  const ratingReport =
    (bond.ratingReport as { url?: string; filename?: string } | undefined) ??
    undefined

  const factsheet = attachments.find((a) =>
    /factsheet|memorandum/i.test(a.label ?? ''),
  )

  const overviewContent = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {bond.shortPitch ? (
          <p className="text-lg text-foreground">{bond.shortPitch as string}</p>
        ) : null}
        {Array.isArray(bond.whyInvest) && bond.whyInvest.length > 0 ? (
          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
              Why investors consider this bond
            </h3>
            <ul className="mt-3 space-y-2">
              {(bond.whyInvest as Array<{ text?: string }>).map((w, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                  <span>{w.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {bond.description ? (
          <div className="mt-6">
            <RichTextRenderer content={bond.description} />
          </div>
        ) : null}
      </div>
      <aside>
        <dl className="space-y-3 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">
              Issue date
            </dt>
            <dd className="font-medium">{formatDay(bond.issueDate as string)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">
              Maturity date
            </dt>
            <dd className="font-medium">
              {formatDay(bond.maturityDate as string)}
            </dd>
          </div>
          {bond.faceValue ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">
                Face value
              </dt>
              <dd className="font-medium">₹{formatINR(bond.faceValue as number)}</dd>
            </div>
          ) : null}
          {bond.payoutStructure === 'zero_coupon' ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">
                Coupon
              </dt>
              <dd className="font-medium">Zero Coupon (paid at maturity)</dd>
            </div>
          ) : bond.couponRate ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">
                Coupon rate
              </dt>
              <dd className="font-medium">
                {formatPct(bond.couponRate as number)}%
                {bond.payoutStructure === 'cumulative' ? '' : ' p.a.'}
              </dd>
            </div>
          ) : null}
          {bond.payoutStructure === 'cumulative' ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">
                Interest type
              </dt>
              <dd className="font-medium">
                Cumulative (interest paid at maturity)
              </dd>
            </div>
          ) : null}
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">
              Payout
            </dt>
            <dd className="font-medium">
              {
                payoutLabel(
                  bond.payoutFrequency as string | undefined,
                  bond.payoutStructure as string | undefined,
                ).label
              }
            </dd>
          </div>
          {bond.payoutStructure === 'cumulative' &&
          compoundingLabel(bond.compoundingFrequency as string | undefined) ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">
                Compounding
              </dt>
              <dd className="font-medium">
                {compoundingLabel(bond.compoundingFrequency as string)}
              </dd>
            </div>
          ) : null}
          {(bond.payoutStructure === 'zero_coupon' ||
            bond.payoutStructure === 'cumulative') &&
          bond.maturityValue != null ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">
                Maturity value
              </dt>
              <dd className="font-medium">
                ₹{formatINR(bond.maturityValue as number)}
              </dd>
            </div>
          ) : null}
        </dl>
      </aside>
    </div>
  )

  const issuerOverview = bond.issuerOverviewOverride ?? issuer?.overview ?? null
  const issuerHighlights =
    (bond.financialHighlightsOverride as
      | Array<{ label?: string; value?: string }>
      | undefined) ??
    ((issuer?.financialHighlights as unknown) as
      | Array<{ label?: string; value?: string }>
      | undefined) ??
    []

  const issuerContent = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {issuer?.name ? (
          <h3 className="text-xl font-semibold">About {issuer.name as string}</h3>
        ) : null}
        {issuerOverview ? (
          <div className="mt-4">
            <RichTextRenderer content={issuerOverview} />
          </div>
        ) : null}
        {issuer ? (
          <p className="mt-4 text-sm text-muted">
            {issuer.sector ? `${issuer.sector as string}. ` : ''}
            {issuer.headquarters ? `Headquartered in ${issuer.headquarters as string}. ` : ''}
            {issuer.foundedYear
              ? `Founded ${issuer.foundedYear as number}. `
              : ''}
          </p>
        ) : null}
      </div>
      {issuerHighlights.length > 0 ? (
        <aside>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Financial highlights
          </h4>
          <dl className="mt-3 space-y-3 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-sm">
            {issuerHighlights.map((h, i) => (
              <div key={i}>
                <dt className="text-xs uppercase tracking-wider text-muted">
                  {h.label}
                </dt>
                <dd className="font-medium">{h.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      ) : null}
    </div>
  )

  const documentsContent =
    attachments.length > 0 || ratingReport?.url ? (
      <ul className="divide-y divide-border rounded-[var(--radius)] border border-border">
        {ratingReport?.url ? (
          <li className="flex items-center justify-between p-4 text-sm">
            <span>Rating report</span>
            <a
              href={ratingReport.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
          </li>
        ) : null}
        {attachments.map((a, i) => {
          const url = typeof a.file === 'string' ? null : a.file?.url
          return (
            <li
              key={i}
              className="flex items-center justify-between p-4 text-sm"
            >
              <span>{a.label}</span>
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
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

  const faqsContent =
    Array.isArray(bond.bondFAQs) && bond.bondFAQs.length > 0 ? (
      <div className="space-y-4">
        {(
          bond.bondFAQs as Array<{ question?: string; answer?: unknown }>
        ).map((f, i) => (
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

  const risksContent = (
    <div>
      <div className="flex items-start gap-3 rounded-[var(--radius)] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
        <p>
          Investments in debt securities are subject to risks including credit
          risk (delay or default in payment) and market risk. Past performance
          and quoted yields are not guarantees of future returns. Please read
          all offer-related documents carefully.
        </p>
      </div>
      {Array.isArray(bond.risks) && bond.risks.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {(
            bond.risks as Array<{ text?: string; severity?: string }>
          ).map((r, i) => {
            const sev = SEVERITY[r.severity ?? 'medium'] ?? SEVERITY.medium!
            return (
              <li
                key={i}
                className="flex items-start gap-3 rounded-[var(--radius)] border border-border p-3 text-sm"
              >
                <span
                  className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${sev.dot}`}
                  aria-label={sev.label}
                />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {sev.label} risk
                  </div>
                  <div>{r.text}</div>
                </div>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )

  return (
    <>
      <JsonLd data={bondJsonLd(bond)} />
      <Section pad="sm" className="border-b border-border bg-foreground/[0.02]">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">
              Home
            </Link>{' '}
            /{' '}
            <Link href="/bonds" className="hover:text-primary">
              Bonds
            </Link>{' '}
            / {issuer?.name as string | undefined} / {bond.displayName as string}
          </nav>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <BondCard
            bond={bond}
            compliance={
              compliance as Parameters<typeof BondCard>[0]['compliance']
            }
            variant="detail-hero"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <EnquireButton productSlug={bond.slug as string} productType="bond" />
            {factsheet ? (
              <Button
                variant="outline"
                href={
                  typeof factsheet.file === 'object'
                    ? (factsheet.file?.url ?? '#')
                    : '#'
                }
                newTab
              >
                <Download className="h-4 w-4" />
                Download Factsheet
              </Button>
            ) : null}
            <AddToCompareButton isin={bond.isin as string} size="md" />
          </div>
        </Container>
      </Section>

      <Section pad="sm">
        <Container>
          <BondDetailTabs
            tabs={[
              { id: 'overview', label: 'Overview', content: overviewContent },
              ...(cashflowView.kind !== 'none'
                ? [
                    {
                      id: 'cashflows',
                      label:
                        cashflowView.kind === 'at_maturity'
                          ? 'Maturity payment'
                          : 'Cashflows',
                      content: <BondCashflowSchedule view={cashflowView} />,
                    },
                  ]
                : []),
              { id: 'issuer', label: 'Issuer', content: issuerContent },
              { id: 'documents', label: 'Documents', content: documentsContent },
              { id: 'faqs', label: 'FAQs', content: faqsContent },
              { id: 'risks', label: 'Risks', content: risksContent },
            ]}
          />
        </Container>
      </Section>

      {similar.length > 0 ? (
        <Section pad="md" className="bg-foreground/[0.02]">
          <Container>
            <h2 className="text-2xl font-semibold">Similar bonds</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {similar.map((b) => (
                <BondCard
                  key={String(b.id)}
                  bond={b}
                  compliance={
                    compliance as Parameters<typeof BondCard>[0]['compliance']
                  }
                />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}

      <Section pad="md">
        <Container size="medium">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Standard bond disclaimer
          </h3>
          <div className="mt-2 text-sm text-muted">
            {disclaimer ? (
              <RichTextRenderer content={disclaimer} />
            ) : (
              <p>
                Prices, YTM, and yields are sourced as of the previous
                trading day and subject to change. Each value carries a
                small &ldquo;· indicative&rdquo; marker next to it on every
                card.
              </p>
            )}
          </div>
        </Container>
      </Section>
    </>
  )
}
