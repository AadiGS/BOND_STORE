import { cache } from 'react'
import type { Where } from 'payload'

import { getPayloadClient } from './payload'

export type ProductsQuery = {
  category?: string[]
  provider?: string[]
  sort?: string
  perPage?: number
  page?: number
}

const SORT_MAP: Record<string, string> = {
  featured: 'listingPriority',
  alpha: 'title',
  default: 'listingPriority',
}

const buildWhere = (q: ProductsQuery): Where => {
  const and: Where[] = [{ status: { equals: 'active' } }]
  if (q.category?.length) and.push({ productCategory: { in: q.category } })
  if (q.provider?.length) {
    and.push({ 'provider.providerName': { in: q.provider } })
  }
  return { and }
}

export const queryProducts = cache(async (q: ProductsQuery) => {
  const where = buildWhere(q)
  const sort = SORT_MAP[q.sort ?? 'default'] ?? SORT_MAP.default!
  const perPage = q.perPage ?? 100
  const page = q.page ?? 1
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'other-products',
      where,
      sort,
      limit: perPage,
      page,
      depth: 2,
    })
    return {
      docs: res.docs as unknown as Array<Record<string, unknown>>,
      totalDocs: res.totalDocs,
      totalPages: res.totalPages,
      page: res.page ?? page,
    }
  } catch {
    return { docs: [], totalDocs: 0, totalPages: 0, page }
  }
})

export const getProductBySlug = cache(async (slug: string) => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'other-products',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
    })
    return (res.docs[0] as unknown as Record<string, unknown> | undefined) ?? null
  } catch {
    return null
  }
})

export const getAllProductSlugs = cache(async (): Promise<string[]> => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'other-products',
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

export const PRODUCT_CATEGORY_LABEL: Record<string, string> = {
  fixed_deposit: 'Fixed Deposits',
  pre_ipo_equity: 'Pre-IPO Equity',
  life_insurance: 'Life Insurance',
  general_insurance: 'General Insurance',
  health_insurance: 'Health Insurance',
  loan_personal: 'Personal Loans',
  loan_home: 'Home Loans',
  loan_mortgage: 'Mortgage Loans',
  loan_business: 'Business Loans',
  estate_planning: 'Estate Planning',
  pms: 'PMS',
  aif: 'AIF',
  other: 'Other',
}
