/**
 * Next.js 15 native sitemap. Includes static marketing routes plus
 * dynamic detail pages for bonds / MFs / other products / insights /
 * published Pages collection entries.
 *
 * lastModified is sourced per record from updatedAt when present; static
 * routes report `new Date()` (acceptable for low-churn marketing pages).
 *
 * Output capped well under the 50,000-URL / 50 MB sitemap limit; if the
 * catalog grows past ~10,000 entries, split into sitemap-bonds.ts /
 * sitemap-mfs.ts and reference them from a sitemap-index.
 */

import type { MetadataRoute } from 'next'

import { getPayloadClient } from '@/lib/payload'
import { getSiteSettings } from '@/lib/site-settings'

type AnyRecord = Record<string, unknown>

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
).replace(/\/$/, '')

const STATIC_ROUTES_ALWAYS: MetadataRoute.Sitemap = [
  { url: `${siteUrl}/`, changeFrequency: 'weekly', priority: 1.0 },
  { url: `${siteUrl}/bonds`, changeFrequency: 'daily', priority: 0.9 },
  { url: `${siteUrl}/mutual-funds`, changeFrequency: 'daily', priority: 0.9 },
  { url: `${siteUrl}/products`, changeFrequency: 'weekly', priority: 0.7 },
  { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.8 },
  { url: `${siteUrl}/contact`, changeFrequency: 'monthly', priority: 0.7 },
  { url: `${siteUrl}/why-bonds`, changeFrequency: 'monthly', priority: 0.7 },
  // /pre-ipo deprecated Phase 13 — route permanent-redirects to /products.
  { url: `${siteUrl}/compare`, changeFrequency: 'monthly', priority: 0.5 },
  { url: `${siteUrl}/enquire`, changeFrequency: 'monthly', priority: 0.6 },
  { url: `${siteUrl}/privacy-policy`, changeFrequency: 'yearly', priority: 0.3 },
  { url: `${siteUrl}/terms`, changeFrequency: 'yearly', priority: 0.3 },
  { url: `${siteUrl}/disclaimers`, changeFrequency: 'yearly', priority: 0.3 },
  { url: `${siteUrl}/cookie-policy`, changeFrequency: 'yearly', priority: 0.3 },
  { url: `${siteUrl}/grievance-redressal`, changeFrequency: 'yearly', priority: 0.3 },
]

// Insights are guarded by the insightsEnabled feature flag.
const STATIC_ROUTE_INSIGHTS: MetadataRoute.Sitemap[number] = {
  url: `${siteUrl}/insights`,
  changeFrequency: 'weekly',
  priority: 0.8,
}

const lastMod = (d: AnyRecord): Date | undefined => {
  const v = d.updatedAt
  if (typeof v !== 'string' && !(v instanceof Date)) return undefined
  const dt = new Date(v)
  return Number.isNaN(dt.getTime()) ? undefined : dt
}

const findOrEmpty = async (
  payload: Awaited<ReturnType<typeof getPayloadClient>>,
  collection: 'bonds' | 'mutual-funds' | 'other-products' | 'insights' | 'pages',
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  where: any,
  limit: number,
): Promise<AnyRecord[]> => {
  try {
    const res = await payload.find({ collection, where, limit, depth: 0 })
    return res.docs as unknown as AnyRecord[]
  } catch {
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getSiteSettings()
  const staticRoutes = settings.insightsEnabled
    ? [...STATIC_ROUTES_ALWAYS, STATIC_ROUTE_INSIGHTS]
    : STATIC_ROUTES_ALWAYS

  let payload: Awaited<ReturnType<typeof getPayloadClient>>
  try {
    payload = await getPayloadClient()
  } catch {
    return staticRoutes.map((r) => ({ ...r, lastModified: new Date() }))
  }

  const activeWhere = { status: { equals: 'active' } }
  const publishedWhere = { status: { equals: 'published' } }
  const [bonds, mfs, others, insights, pages] = await Promise.all([
    findOrEmpty(payload, 'bonds', activeWhere, 1000),
    // MF/Product detail routes 404 outright when their listing flag is off
    // (see app/(frontend)/mutual-funds/[slug]/page.tsx and
    // app/(frontend)/products/[slug]/page.tsx) -- submitting those URLs in
    // the sitemap while the flag is off puts dead links in front of search
    // engines. Gate on the same flag the page route itself checks.
    settings.mutualFundsListingEnabled
      ? findOrEmpty(payload, 'mutual-funds', activeWhere, 1000)
      : Promise.resolve([] as AnyRecord[]),
    settings.otherProductsListingEnabled
      ? findOrEmpty(payload, 'other-products', activeWhere, 500)
      : Promise.resolve([] as AnyRecord[]),
    settings.insightsEnabled
      ? findOrEmpty(payload, 'insights', publishedWhere, 1000)
      : Promise.resolve([] as AnyRecord[]),
    findOrEmpty(payload, 'pages', publishedWhere, 500),
  ])

  const RESERVED = new Set([
    'home', 'bonds', 'mutual-funds', 'products', 'pre-ipo',
    'insights', 'enquire', 'thank-you', 'unsubscribed', 'compare',
    'sandbox', 'api', 'privacy-policy', 'terms', 'disclaimers',
    'cookie-policy', 'grievance-redressal', 'about', 'contact', 'why-bonds',
  ])

  const fromDocs = (
    docs: AnyRecord[],
    pathPrefix: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    skipReserved = false,
  ): MetadataRoute.Sitemap =>
    (docs as AnyRecord[])
      .map((d) => {
        const slug = d.slug as string | undefined
        if (!slug) return null
        if (skipReserved && RESERVED.has(slug)) return null
        return {
          url: `${siteUrl}${pathPrefix}/${slug}`,
          lastModified: lastMod(d) ?? new Date(),
          changeFrequency,
          priority,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)

  return [
    ...staticRoutes.map((r) => ({ ...r, lastModified: new Date() })),
    ...fromDocs(bonds, '/bonds', 0.8, 'daily'),
    ...fromDocs(mfs, '/mutual-funds', 0.7, 'daily'),
    ...fromDocs(others, '/products', 0.5, 'weekly'),
    ...(settings.insightsEnabled ? fromDocs(insights, '/insights', 0.7, 'monthly') : []),
    ...fromDocs(pages, '', 0.6, 'monthly', true),
  ]
}
