import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { getAllPublishedSlugs, getPageBySlug } from '@/lib/pages'

const RESERVED_SLUGS = new Set([
  'bonds',
  'mutual-funds',
  'products',
  'pre-ipo',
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

type Params = { params: Promise<{ slug: string }> }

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

export default async function MarketingPage({ params }: Params) {
  const { slug } = await params
  if (RESERVED_SLUGS.has(slug)) notFound()

  const page = await getPageBySlug(slug)
  if (!page) notFound()

  return <BlockRenderer layout={page.layout} />
}
