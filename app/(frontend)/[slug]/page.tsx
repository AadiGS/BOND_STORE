import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { LivePageRenderer } from '@/components/preview/LivePageRenderer'
import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { getAllPublishedSlugs, getPageBySlug } from '@/lib/pages'

const RESERVED_SLUGS = new Set([
  'bonds',
  'mutual-funds',
  'products',
  'pre-ipo',
  'why-bonds',
  'contact',
  'about',
  'insights',
  'enquire',
  'thank-you',
  'unsubscribed',
  'compare',
  'sandbox',
  'api',
  'home',
  // legal routes have dedicated React pages
  'privacy-policy',
  'terms',
  'disclaimers',
  'cookie-policy',
  'grievance-redressal',
])

type Params = {
  params: Promise<{ slug: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  if (RESERVED_SLUGS.has(slug)) return {}
  const page = await getPageBySlug(slug)
  if (!page) return {}
  return {
    title: page.metaTitle,
    description: page.metaDescription,
  }
}

export async function generateStaticParams() {
  const slugs = await getAllPublishedSlugs()
  return slugs
    .filter((s) => !RESERVED_SLUGS.has(s))
    .map((slug) => ({ slug }))
}

export default async function MarketingPage({ params, searchParams }: Params) {
  const { slug } = await params
  if (RESERVED_SLUGS.has(slug)) notFound()

  const page = await getPageBySlug(slug)
  if (!page) notFound()

  const sp = (await searchParams) ?? {}
  const isPreview =
    sp['live-preview'] === 'true' || sp.livePreview === 'true'

  if (isPreview) {
    return (
      <LivePageRenderer
        initialPage={page}
        serverURL={process.env.NEXT_PUBLIC_SITE_URL ?? ''}
      />
    )
  }
  return <BlockRenderer layout={page.layout} />
}
