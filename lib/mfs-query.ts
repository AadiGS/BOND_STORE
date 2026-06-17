import { cache } from 'react'
import type { Where } from 'payload'

import { getPayloadClient } from './payload'

export type MFsQuery = {
  search?: string
  category?: string[]
  amc?: string[]
  planType?: string[]
  optionType?: string[]
  riskometer?: string[]
  returns3YMin?: number
  returns3YMax?: number
  sipBucket?: string[]
  status?: string[]
  sort?: string
  page?: number
  perPage?: number
}

export const DEFAULT_PER_PAGE = 20

const SORT_MAP: Record<string, string> = {
  returns1Y_desc: '-returns1Y',
  returns3Y_desc: '-returns3Y',
  expense_asc: 'expenseRatio',
  aum_desc: '-aum',
  newest: '-createdAt',
  default: 'schemeName',
}

const buildWhere = (q: MFsQuery): Where => {
  const and: Where[] = []
  if (!q.status?.length) and.push({ status: { equals: 'active' } })
  else and.push({ status: { in: q.status } })

  if (q.search) {
    and.push({
      or: [
        { schemeName: { like: q.search } },
        { schemeCode: { like: q.search } },
        { amcNameCached: { like: q.search } },
      ],
    })
  }
  if (q.category?.length) and.push({ category: { in: q.category } })
  if (q.amc?.length) and.push({ amc: { in: q.amc } })
  if (q.planType?.length) and.push({ planType: { in: q.planType } })
  if (q.optionType?.length) and.push({ optionType: { in: q.optionType } })
  if (q.riskometer?.length) and.push({ riskometer: { in: q.riskometer } })
  if (q.returns3YMin != null) {
    and.push({ returns3Y: { greater_than_equal: q.returns3YMin } })
  }
  if (q.returns3YMax != null) {
    and.push({ returns3Y: { less_than_equal: q.returns3YMax } })
  }
  if (q.sipBucket?.length) {
    const ors: Where[] = []
    if (q.sipBucket.includes('under_500')) {
      ors.push({ minSIPAmount: { less_than_equal: 499 } })
    }
    if (q.sipBucket.includes('500_to_1000')) {
      ors.push({
        and: [
          { minSIPAmount: { greater_than_equal: 500 } },
          { minSIPAmount: { less_than_equal: 1000 } },
        ],
      })
    }
    if (q.sipBucket.includes('over_1000')) {
      ors.push({ minSIPAmount: { greater_than: 1000 } })
    }
    if (ors.length > 0) and.push({ or: ors })
  }
  return { and }
}

export const queryMFs = cache(async (q: MFsQuery) => {
  const where = buildWhere(q)
  const sort = SORT_MAP[q.sort ?? 'default'] ?? SORT_MAP.default!
  const perPage = q.perPage ?? DEFAULT_PER_PAGE
  const page = q.page ?? 1
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'mutual-funds',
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

export const getMFBySlug = cache(async (slug: string) => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'mutual-funds',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
    })
    return (res.docs[0] as unknown as Record<string, unknown> | undefined) ?? null
  } catch {
    return null
  }
})

export const getAllMFSlugs = cache(async (): Promise<string[]> => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'mutual-funds',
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

export const getAllAMCs = cache(async () => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'amcs',
      where: { isActive: { equals: true } },
      limit: 200,
      depth: 0,
    })
    return res.docs as unknown as Array<{
      id: string | number
      name: string
      shortName?: string
    }>
  } catch {
    return []
  }
})

export const getStandardMFDisclaimer = cache(async () => {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({ slug: 'legal-blocks' })) as {
      standardMFDisclaimer?: unknown
    }
    return lb.standardMFDisclaimer ?? null
  } catch {
    return null
  }
})
