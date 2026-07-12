import { cache } from 'react'
import type { Where } from 'payload'

import { refreshBondMath, refreshBondsList } from './bond-refresh'
import { getPayloadClient } from './payload'

export type BondsQuery = {
  search?: string
  issuerType?: string[]
  bondCategory?: string[]
  ratingTier?: string[]
  ytmMin?: number
  ytmMax?: number
  tenure?: string[]
  payoutFrequency?: string[]
  minInvestmentMax?: number
  taxStatus?: string[]
  security?: string[]
  listing?: string[]
  sort?: string
  page?: number
  perPage?: number
}

export const DEFAULT_PER_PAGE = 20

const SORT_MAP: Record<string, string> = {
  ytm_desc: '-ytmComputed',
  ytm_asc: 'ytmComputed',
  tenure_asc: 'tenureRemainingDays',
  tenure_desc: '-tenureRemainingDays',
  rating_desc: 'creditRating',
  newest: '-createdAt',
  closing_soon: 'tenureRemainingDays',
  featured: 'listingPriority',
  default: 'listingPriority',
}

const buildWhere = (q: BondsQuery): Where => {
  const and: Where[] = [{ status: { equals: 'active' } }]

  if (q.search) {
    and.push({
      or: [
        { displayName: { like: q.search } },
        { isin: { like: q.search } },
        { issuerNameCached: { like: q.search } },
      ],
    })
  }
  if (q.issuerType?.length) {
    and.push({ 'issuer.issuerType': { in: q.issuerType } })
  }
  if (q.bondCategory?.length) {
    and.push({ bondCategory: { in: q.bondCategory } })
  }
  if (q.ytmMin != null) {
    and.push({ ytmComputed: { greater_than_equal: q.ytmMin } })
  }
  if (q.ytmMax != null) {
    and.push({ ytmComputed: { less_than_equal: q.ytmMax } })
  }
  if (q.tenure?.length) {
    and.push({ tenureBucket: { in: q.tenure } })
  }
  if (q.payoutFrequency?.length) {
    and.push({ payoutFrequency: { in: q.payoutFrequency } })
  }
  if (q.minInvestmentMax != null) {
    and.push({ minOrderValue: { less_than_equal: q.minInvestmentMax } })
  }
  if (q.security?.length) {
    and.push({ securityType: { in: q.security } })
  }
  if (q.listing?.length) {
    and.push({ listing: { in: q.listing } })
  }
  if (q.taxStatus?.includes('tax_free')) {
    and.push({ bondCategory: { equals: 'tax_free' } })
  }

  // Rating tier filter: prefix-match on creditRating.
  if (q.ratingTier?.length) {
    const tierPrefixes: Record<string, string> = {
      AAA: 'AAA',
      AA: 'AA',
      A: 'A',
      BBB: 'BBB',
    }
    const ors = q.ratingTier
      .map((t) => tierPrefixes[t])
      .filter(Boolean)
      .map((p) => ({ creditRating: { like: p } }))
    if (ors.length > 0) and.push({ or: ors })
  }

  return { and }
}

export const queryBonds = cache(async (q: BondsQuery) => {
  const where = buildWhere(q)
  const sort = SORT_MAP[q.sort ?? 'default'] ?? SORT_MAP.default!
  const perPage = q.perPage ?? DEFAULT_PER_PAGE
  const page = q.page ?? 1
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'bonds',
      where,
      sort,
      limit: perPage,
      page,
      depth: 2,
    })
    return {
      docs: refreshBondsList(
        res.docs as unknown as Array<Record<string, unknown>>,
      ),
      totalDocs: res.totalDocs,
      totalPages: res.totalPages,
      page: res.page ?? page,
    }
  } catch {
    return { docs: [], totalDocs: 0, totalPages: 0, page }
  }
})

export const getBondBySlug = cache(async (slug: string) => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'bonds',
      where: { slug: { equals: slug }, status: { equals: 'active' } },
      limit: 1,
      depth: 2,
    })
    const doc = res.docs[0] as unknown as Record<string, unknown> | undefined
    return doc ? refreshBondMath(doc) : null
  } catch {
    return null
  }
})

export const getBondByISIN = cache(async (isin: string) => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'bonds',
      where: { isin: { equals: isin } },
      limit: 1,
      depth: 2,
    })
    const doc = res.docs[0] as unknown as Record<string, unknown> | undefined
    return doc ? refreshBondMath(doc) : null
  } catch {
    return null
  }
})

export const getAllBondSlugs = cache(async (): Promise<string[]> => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'bonds',
      where: { status: { equals: 'active' } },
      limit: 500,
      depth: 0,
    })
    return (res.docs as unknown as Array<Record<string, unknown>>)
      .map((d) => d.slug as string | undefined)
      .filter((s): s is string => Boolean(s))
  } catch {
    return []
  }
})

export const getCompliance = cache(async () => {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({ slug: 'compliance' })) as unknown as
      | Record<string, unknown>
      | null
  } catch {
    return null
  }
})

export const getBrand = cache(async () => {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({ slug: 'brand' })) as unknown as
      | Record<string, unknown>
      | null
  } catch {
    return null
  }
})
