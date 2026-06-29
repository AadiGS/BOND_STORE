import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { InsightCard } from '@/components/insights/InsightCard'
import { ShareButtons } from '@/components/insights/ShareButtons'
import { JsonLd } from '@/components/seo/JsonLd'
import { insightArticleJsonLd } from '@/lib/structured-data'
import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import { formatDay } from '@/lib/format'
import { getCompliance } from '@/lib/bonds-query'
import {
  getAllInsightSlugs,
  getCategoryLabel,
  getInsightBySlug,
  getRelatedInsights,
  type InsightRecord,
} from '@/lib/insights-query'
import { getHeadingsFromLexical } from '@/lib/lexical-headings'
import { getPayloadClient } from '@/lib/payload'
import { getSiteSettings } from '@/lib/site-settings'

type Params = {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  // Skip static generation when insights are disabled. The route still
  // resolves dynamically and 404s in the handler below.
  const settings = await getSiteSettings()
  if (!settings.insightsEnabled) return []
  const slugs = await getAllInsightSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const insight = await getInsightBySlug(slug)
  if (!insight) return {}
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? ''
  return {
    title: insight.metaTitle ?? insight.title,
    description: insight.metaDescription ?? insight.excerpt,
    alternates: { canonical: `${siteUrl}/insights/${slug}` },
    robots: insight.noIndex ? { index: false, follow: false } : undefined,
  }
}

const resolveImage = (
  m: unknown,
): { url: string; alt: string } | null => {
  if (!m || typeof m !== 'object') return null
  const obj = m as { url?: string; alt?: string }
  return obj.url ? { url: obj.url, alt: obj.alt ?? '' } : null
}

async function getStandardBondDisclaimer(): Promise<unknown> {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({ slug: 'legal-blocks' })) as {
      standardBondDisclaimer?: unknown
    }
    return lb.standardBondDisclaimer ?? null
  } catch {
    return null
  }
}

export default async function InsightDetailPage({ params }: Params) {
  const settings = await getSiteSettings()
  if (!settings.insightsEnabled) notFound()

  const { slug } = await params
  const insight = await getInsightBySlug(slug)
  if (!insight) notFound()

  const [related, disclaimer, compliance] = await Promise.all([
    getRelatedInsights(insight, 3),
    getStandardBondDisclaimer(),
    getCompliance(),
  ])

  const cover = resolveImage(insight.coverImage)
  const author =
    insight.author && typeof insight.author === 'object'
      ? (insight.author as { name?: string; photo?: unknown; bio?: string })
      : null
  const authorPhoto = author ? resolveImage(author.photo) : null

  const headings = getHeadingsFromLexical(insight.content)
  const categoryLabel = getCategoryLabel(insight.category)

  // HR4: never hardcode contact details. Compliance global is the only
  // source. If the global is unreachable or the field is empty, suppress
  // the comments-disabled line entirely rather than ship a wrong email.
  const grievanceEmail =
    (compliance as { grievanceOfficer?: { email?: string } } | null)
      ?.grievanceOfficer?.email ?? null

  // Absolute URL for share intents. Falls back to a relative path if the env
  // var is missing in dev — share dialogs will still open, just with a partial
  // URL preview.
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? ''
  const shareUrl = `${siteUrl}/insights/${insight.slug ?? ''}`
  const shareTitle = insight.title ?? 'Insight'

  return (
    <article>
      <JsonLd data={insightArticleJsonLd(insight)} />
      {/* Hero */}
      <Section pad="md" className="bg-foreground/[0.02]">
        <Container size="medium">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-muted"
          >
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link href="/" className="hover:text-primary">
                  Home
                </Link>
              </li>
              <li aria-hidden>›</li>
              <li>
                <Link href="/insights" className="hover:text-primary">
                  Insights
                </Link>
              </li>
              {categoryLabel ? (
                <>
                  <li aria-hidden>›</li>
                  <li>
                    <Link
                      href={`/insights?category=${insight.category}`}
                      className="hover:text-primary"
                    >
                      {categoryLabel}
                    </Link>
                  </li>
                </>
              ) : null}
              <li aria-hidden>›</li>
              <li
                className="truncate text-foreground"
                title={insight.title}
              >
                {insight.title}
              </li>
            </ol>
          </nav>

          <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">
            {insight.title}
          </h1>
          {insight.excerpt ? (
            <p className="mt-3 max-w-3xl text-lg text-muted">
              {insight.excerpt}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
            <div className="flex flex-wrap items-center gap-4">
              {authorPhoto?.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={authorPhoto.url}
                  alt={author?.name ?? ''}
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : null}
              {author?.name ? (
                <span className="font-medium text-foreground">
                  {author.name}
                </span>
              ) : null}
              <span>
                {formatDay(insight.publishedAt as string | Date | null | undefined)}
              </span>
              {insight.readingTimeMinutes ? (
                <span>· {insight.readingTimeMinutes} min read</span>
              ) : null}
            </div>
            <ShareButtons url={shareUrl} title={shareTitle} />
          </div>
        </Container>
      </Section>

      {cover?.url ? (
        <div className="bg-foreground/[0.02]">
          <Container size="medium" className="pb-8">
            <figure className="overflow-hidden rounded-[var(--radius)] border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cover.url}
                alt={cover.alt}
                className="aspect-video w-full object-cover"
              />
              {insight.coverImageCaption ? (
                <figcaption className="px-4 py-2 text-xs text-muted">
                  {insight.coverImageCaption}
                </figcaption>
              ) : null}
            </figure>
          </Container>
        </div>
      ) : null}

      {/* Body + ToC sidebar */}
      <Section pad="lg">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,_1fr)_18rem]">
            <div className="min-w-0 max-w-prose">
              <RichTextRenderer
                content={insight.content}
                withHeadingAnchors
              />

              {Array.isArray(insight.contentBlocks) &&
              insight.contentBlocks.length > 0 ? (
                <div className="mt-8">
                  <BlockRenderer layout={insight.contentBlocks} />
                </div>
              ) : null}

              <div className="mt-10 border-t border-border pt-6">
                <ShareButtons url={shareUrl} title={shareTitle} />
              </div>
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-6">
                {headings.length > 0 ? (
                  <nav aria-label="Table of contents">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      On this page
                    </h2>
                    <ol className="mt-3 space-y-1 text-sm">
                      {headings.map((h) => (
                        <li
                          key={h.slug}
                          className={
                            h.level === 3 ? 'pl-3 text-muted' : 'text-foreground'
                          }
                        >
                          <a
                            href={`#${h.slug}`}
                            className="hover:text-primary"
                          >
                            {h.text}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                ) : null}

                <div className="rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4">
                  <h3 className="text-sm font-semibold">Get our updates</h3>
                  <p className="mt-1 text-xs text-muted">
                    Tell us what you&rsquo;re researching and we&rsquo;ll get
                    back with relevant ideas. No spam, no automated calls.
                  </p>
                  <Button
                    href="/enquire?source=insights"
                    size="sm"
                    className="mt-3 w-full"
                  >
                    Enquire Now
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </Section>

      {/* Related */}
      {related.length > 0 ? (
        <Section pad="md" className="bg-foreground/[0.02]">
          <Container>
            <h2 className="text-2xl font-semibold">Related insights</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r: InsightRecord) => (
                <InsightCard key={String(r.id ?? r.slug)} insight={r} />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}

      {/* Disclaimer + comments-disabled note */}
      <Section pad="md">
        <Container size="medium">
          {disclaimer ? (
            <div className="rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-5">
              <h3 className="text-sm font-semibold">Disclaimer</h3>
              <div className="mt-2 text-sm text-muted">
                <RichTextRenderer content={disclaimer} />
              </div>
            </div>
          ) : null}
          <p className="mt-6 text-xs text-muted">
            {grievanceEmail ? (
              <>
                Comments are not enabled on insights. To share feedback or
                report an issue, please email{' '}
                <a
                  href={`mailto:${grievanceEmail}`}
                  className="underline hover:text-primary"
                >
                  {grievanceEmail}
                </a>
                .
              </>
            ) : (
              <>
                Comments are not enabled on insights. To share feedback, please
                reach our Grievance Officer via the contact details on the{' '}
                <Link
                  href="/grievance-redressal"
                  className="underline hover:text-primary"
                >
                  Grievance Redressal
                </Link>{' '}
                page.
              </>
            )}
          </p>
        </Container>
      </Section>
    </article>
  )
}
