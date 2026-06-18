import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertCircle, AlertTriangle, Download } from 'lucide-react'

import { BondDetailTabs } from '@/components/product/BondDetailTabs'
import { EnquireButton } from '@/components/product/EnquireButton'
import { TagPills } from '@/components/product/TagPills'
import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'
import { cn } from '@/lib/utils'
import {
  getAllProductSlugs,
  getProductBySlug,
  PRODUCT_CATEGORY_LABEL,
} from '@/lib/products-query'
import { getSiteSettings } from '@/lib/site-settings'

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) return {}
  return {
    title: (product.metaTitle as string) || (product.title as string),
    description: product.metaDescription as string | undefined,
  }
}

export async function generateStaticParams() {
  const settings = await getSiteSettings()
  if (!settings.otherProductsListingEnabled) return []
  const slugs = await getAllProductSlugs()
  return slugs.map((slug) => ({ slug }))
}

const NOTE_TONE: Record<string, string> = {
  info: 'border-blue-200 bg-blue-50 text-blue-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  critical: 'border-red-200 bg-red-50 text-red-900',
}

const NOTE_LABEL: Record<string, string> = {
  info: 'Note',
  warning: 'Warning',
  critical: 'Critical',
}

const enforceIndicative = (s: string | undefined): string => {
  if (!s) return ''
  if (s.includes('%') && !/indicative/i.test(s)) return `${s} (indicative)`
  return s
}

export default async function ProductDetailPage({ params }: Params) {
  const settings = await getSiteSettings()
  if (!settings.otherProductsListingEnabled) notFound()

  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const provider = product.provider as
    | {
        providerName?: string
        providerLogo?: { url?: string } | string
        providerType?: string
        providerWebsite?: string
      }
    | undefined
  const providerLogoUrl =
    provider?.providerLogo && typeof provider.providerLogo === 'object'
      ? provider.providerLogo.url
      : undefined

  const keyFacts =
    ((product.keyFacts as Array<{
      label?: string
      value?: string
      sortOrder?: number
    }>) ?? [])
      .slice()
      .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100))

  const importantNotes =
    (product.importantNotes as Array<{
      text?: string
      severity?: 'info' | 'warning' | 'critical'
    }>) ?? []

  const documentsRequired =
    (product.documentsRequired as Array<{
      documentName?: string
      notes?: string
    }>) ?? []

  const attachments =
    (product.attachments as Array<{
      file?: { url?: string } | string
      label?: string
    }>) ?? []

  const howItWorks =
    ((product.howItWorks as Array<{
      stepNumber?: number
      title?: string
      description?: unknown
    }>) ?? [])
      .slice()
      .sort((a, b) => (a.stepNumber ?? 100) - (b.stepNumber ?? 100))

  const ctaLabel = (product.ctaLabel as string) || 'Enquire Now'

  const overviewContent = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {product.shortPitch ? (
          <p className="text-lg text-foreground">{product.shortPitch as string}</p>
        ) : null}
        {Array.isArray(product.whyConsider) && product.whyConsider.length > 0 ? (
          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
              Why consider this
            </h3>
            <ul className="mt-3 space-y-2">
              {(product.whyConsider as Array<{ text?: string }>).map((w, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                  <span>{w.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {product.description ? (
          <div className="mt-6">
            <RichTextRenderer content={product.description} />
          </div>
        ) : null}
      </div>
      <aside>
        <dl className="space-y-3 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted">Provider</dt>
            <dd className="font-medium">{provider?.providerName}</dd>
          </div>
          {provider?.providerType ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Type</dt>
              <dd>{provider.providerType}</dd>
            </div>
          ) : null}
          {provider?.providerWebsite ? (
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Website</dt>
              <dd>
                <a
                  href={provider.providerWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Visit
                </a>
              </dd>
            </div>
          ) : null}
        </dl>
      </aside>
    </div>
  )

  const keyFactsContent =
    keyFacts.length > 0 ? (
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {keyFacts.map((f, i) => (
          <div key={i} className="rounded-[var(--radius)] border border-border p-4">
            <dt className="text-xs uppercase tracking-wider text-muted">
              {f.label}
            </dt>
            <dd className="mt-1 text-sm font-medium">
              {enforceIndicative(f.value)}
            </dd>
          </div>
        ))}
      </dl>
    ) : (
      <p className="text-sm text-muted">No key facts listed.</p>
    )

  const howItWorksContent =
    howItWorks.length > 0 ? (
      <ol className="space-y-4">
        {howItWorks.map((step, i) => (
          <li key={i} className="flex gap-4">
            <div className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-white">
              {step.stepNumber ?? i + 1}
            </div>
            <div>
              <h4 className="text-sm font-semibold">{step.title}</h4>
              <div className="mt-1 text-sm text-muted">
                <RichTextRenderer content={step.description} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    ) : (
      <p className="text-sm text-muted">No process steps listed.</p>
    )

  const eligibilityContent = product.eligibility ? (
    <RichTextRenderer content={product.eligibility} />
  ) : (
    <p className="text-sm text-muted">Eligibility details not specified.</p>
  )

  const documentsContent =
    documentsRequired.length > 0 || attachments.length > 0 ? (
      <div className="space-y-6">
        {documentsRequired.length > 0 ? (
          <div>
            <h4 className="text-sm font-semibold">Documents required</h4>
            <ul className="mt-2 space-y-2 text-sm">
              {documentsRequired.map((d, i) => (
                <li key={i} className="rounded border border-border p-3">
                  <div className="font-medium">{d.documentName}</div>
                  {d.notes ? (
                    <div className="mt-0.5 text-xs text-muted">{d.notes}</div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {attachments.length > 0 ? (
          <div>
            <h4 className="text-sm font-semibold">Attachments</h4>
            <ul className="mt-2 divide-y divide-border rounded-[var(--radius)] border border-border">
              {attachments.map((a, i) => {
                const url = typeof a.file === 'string' ? null : a.file?.url
                return (
                  <li
                    key={i}
                    className="flex items-center justify-between p-3 text-sm"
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
          </div>
        ) : null}
      </div>
    ) : (
      <p className="text-sm text-muted">No documents listed.</p>
    )

  const faqs =
    (product.productFAQs as Array<{ question?: string; answer?: unknown }>) ??
    []
  const faqsContent =
    faqs.length > 0 ? (
      <div className="space-y-4">
        {faqs.map((f, i) => (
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

  const importantNotesContent = (
    <div>
      <div className="flex items-start gap-3 rounded-[var(--radius)] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
        <p>
          Please read these notes carefully. They contain key disclosures,
          exclusions, and conditions that materially affect the product.
        </p>
      </div>
      {importantNotes.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {importantNotes.map((n, i) => (
            <li
              key={i}
              className={cn(
                'flex items-start gap-3 rounded-[var(--radius)] border p-3 text-sm',
                NOTE_TONE[n.severity ?? 'info'] ?? NOTE_TONE.info,
              )}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider opacity-80">
                  {NOTE_LABEL[n.severity ?? 'info']}
                </div>
                <div>{n.text}</div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted">No important notes listed.</p>
      )}
    </div>
  )

  return (
    <>
      <Section pad="sm" className="border-b border-border bg-foreground/[0.02]">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> /{' '}
            <Link href="/products" className="hover:text-primary">
              Other Products
            </Link>{' '}
            / {product.title as string}
          </nav>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <div className="flex items-start gap-4">
            {providerLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={providerLogoUrl}
                alt={provider?.providerName ?? ''}
                className="h-14 w-14 flex-shrink-0 rounded border border-border object-contain"
              />
            ) : (
              <div className="grid h-14 w-14 flex-shrink-0 place-items-center rounded bg-primary/10 text-sm font-semibold text-primary">
                {(provider?.providerName ?? 'PR').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="flex-1">
              <div className="text-xs uppercase tracking-wider text-muted">
                {PRODUCT_CATEGORY_LABEL[product.productCategory as string] ??
                  product.productCategory}
              </div>
              <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">
                {product.title as string}
              </h1>
              <div className="mt-2 text-sm text-muted">
                {provider?.providerName}
              </div>
              {product.shortPitch ? (
                <p className="mt-3 max-w-3xl text-lg text-foreground">
                  {product.shortPitch as string}
                </p>
              ) : null}
              <div className="mt-4">
                <TagPills tags={product.tags as never} max={8} />
              </div>
              <div className="mt-5">
                <EnquireButton
                  label={ctaLabel}
                  productSlug={product.slug as string}
                  productType="other"
                  size="lg"
                />
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section pad="sm">
        <Container>
          <BondDetailTabs
            tabs={[
              { id: 'overview', label: 'Overview', content: overviewContent },
              { id: 'key-facts', label: 'Key Facts', content: keyFactsContent },
              { id: 'how-it-works', label: 'How It Works', content: howItWorksContent },
              { id: 'eligibility', label: 'Eligibility', content: eligibilityContent },
              { id: 'documents', label: 'Documents', content: documentsContent },
              { id: 'faqs', label: 'FAQs', content: faqsContent },
              { id: 'notes', label: `Important Notes${importantNotes.length ? ` (${importantNotes.length})` : ''}`, content: importantNotesContent },
            ]}
            defaultId="overview"
          />
        </Container>
      </Section>
    </>
  )
}
