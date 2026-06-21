/**
 * Server-side query helpers for the Insights collection.
 * All wrapped in React.cache so a request that hits the same call multiple
 * times pays the DB cost once.
 */

import { cache } from 'react'

import { getPayloadClient } from './payload'

type AnyRecord = Record<string, unknown>

export type InsightRecord = AnyRecord & {
  id?: string | number
  title?: string
  slug?: string
  status?: string
  publishedAt?: string | Date | null
  excerpt?: string
  coverImage?: AnyRecord | string | number | null
  coverImageCaption?: string
  category?: string
  tags?: Array<AnyRecord | string | number>
  author?: AnyRecord | string | number | null
  content?: unknown
  contentBlocks?: Array<AnyRecord & { blockType?: string }>
  readingTimeMinutes?: number
  relatedInsights?: Array<AnyRecord | string | number>
  metaTitle?: string
  metaDescription?: string
  ogImage?: AnyRecord | string | number | null
  noIndex?: boolean
}

export const getAllInsightSlugs = cache(async (): Promise<string[]> => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'insights',
      where: { status: { equals: 'published' } },
      limit: 500,
      depth: 0,
    })
    return (res.docs as unknown as Array<AnyRecord>)
      .map((d) => d.slug as string | undefined)
      .filter((s): s is string => Boolean(s))
  } catch {
    return []
  }
})

export const getInsightBySlug = cache(
  async (slug: string): Promise<InsightRecord | null> => {
    try {
      const payload = await getPayloadClient()
      const res = await payload.find({
        collection: 'insights',
        where: {
          slug: { equals: slug },
          status: { equals: 'published' },
        },
        limit: 1,
        depth: 2,
      })
      return (res.docs[0] as unknown as InsightRecord | undefined) ?? null
    } catch {
      return null
    }
  },
)

export type InsightsQueryArgs = {
  category?: string
  tags?: string[]
  search?: string
  page?: number
  perPage?: number
}

export type InsightsQueryResult = {
  docs: InsightRecord[]
  totalDocs: number
  totalPages: number
  page: number
  perPage: number
}

export const queryInsights = cache(
  async ({
    category,
    tags,
    search,
    page = 1,
    perPage = 12,
  }: InsightsQueryArgs): Promise<InsightsQueryResult> => {
    try {
      const payload = await getPayloadClient()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const and: any[] = [{ status: { equals: 'published' } }]
      if (category) and.push({ category: { equals: category } })
      if (Array.isArray(tags) && tags.length > 0) {
        and.push({ tags: { in: tags } })
      }
      if (search && search.trim()) {
        and.push({ title: { like: search.trim() } })
      }
      const res = await payload.find({
        collection: 'insights',
        where: { and },
        sort: '-publishedAt',
        page,
        limit: perPage,
        depth: 2,
      })
      return {
        docs: res.docs as unknown as InsightRecord[],
        totalDocs: res.totalDocs ?? res.docs.length,
        totalPages: res.totalPages ?? 1,
        page: res.page ?? page,
        perPage,
      }
    } catch {
      return { docs: [], totalDocs: 0, totalPages: 1, page, perPage }
    }
  },
)

/**
 * Pick related insights based on shared category and tag overlap.
 * Manual `relatedInsights` on the doc take priority; we top up from
 * category/tag matches to reach `limit`.
 */
export const getRelatedInsights = cache(
  async (
    current: InsightRecord,
    limit = 3,
  ): Promise<InsightRecord[]> => {
    const out: InsightRecord[] = []
    const seenIds = new Set<string | number>()
    if (current.id !== undefined) seenIds.add(current.id)

    // Manual picks first.
    if (Array.isArray(current.relatedInsights)) {
      for (const r of current.relatedInsights) {
        if (typeof r === 'object' && r) {
          const rec = r as InsightRecord
          if (rec.id !== undefined && !seenIds.has(rec.id) && rec.status === 'published') {
            out.push(rec)
            seenIds.add(rec.id)
            if (out.length >= limit) return out
          }
        }
      }
    }

    // Tag-based top up.
    const tagIds = Array.isArray(current.tags)
      ? current.tags
          .map((t) =>
            typeof t === 'object' && t ? (t as AnyRecord).id : t,
          )
          .filter((v): v is string | number => v !== undefined && v !== null)
      : []

    try {
      const payload = await getPayloadClient()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const orClauses: any[] = []
      if (current.category) orClauses.push({ category: { equals: current.category } })
      if (tagIds.length > 0) orClauses.push({ tags: { in: tagIds } })
      if (orClauses.length === 0) return out

      const res = await payload.find({
        collection: 'insights',
        where: {
          and: [
            { status: { equals: 'published' } },
            { or: orClauses },
          ],
        },
        sort: '-publishedAt',
        limit: limit * 3, // overfetch for de-dupe
        depth: 1,
      })
      for (const d of res.docs as unknown as InsightRecord[]) {
        if (d.id !== undefined && !seenIds.has(d.id)) {
          out.push(d)
          seenIds.add(d.id)
          if (out.length >= limit) break
        }
      }
    } catch {
      // fall through; return whatever we have
    }
    return out
  },
)

export type CategoryOption = { value: string; label: string }

export const INSIGHT_CATEGORIES: CategoryOption[] = [
  { value: 'bond_basics', label: 'Bond Basics' },
  { value: 'mutual_funds', label: 'Mutual Funds' },
  { value: 'tax', label: 'Tax' },
  { value: 'market_news', label: 'Market News' },
  { value: 'regulatory_updates', label: 'Regulatory Updates' },
  { value: 'investor_education', label: 'Investor Education' },
  { value: 'case_studies', label: 'Case Studies' },
  { value: 'other', label: 'Other' },
]

export const getCategoryLabel = (value?: string): string =>
  INSIGHT_CATEGORIES.find((c) => c.value === value)?.label ?? value ?? ''
