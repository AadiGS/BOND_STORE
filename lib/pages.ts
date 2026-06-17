import { cache } from 'react'

import { getPayloadClient } from './payload'

export type PageRecord = Record<string, unknown> & {
  id?: string | number
  title?: string
  slug?: string
  status?: string
  layout?: Array<Record<string, unknown> & { blockType?: string }>
  metaTitle?: string
  metaDescription?: string
}

/**
 * Fetch a Page by slug. Returns null if not found or DB unreachable.
 * Public pages must be status=published; admin preview is not yet wired here.
 */
export const getPageBySlug = cache(
  async (slug: string): Promise<PageRecord | null> => {
    try {
      const payload = await getPayloadClient()
      const res = await payload.find({
        collection: 'pages',
        where: {
          slug: { equals: slug },
          status: { equals: 'published' },
        },
        limit: 1,
        depth: 2,
      })
      return (res.docs[0] as unknown as PageRecord | undefined) ?? null
    } catch {
      return null
    }
  },
)

export const getAllPublishedSlugs = cache(async (): Promise<string[]> => {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'pages',
      where: { status: { equals: 'published' } },
      limit: 200,
      depth: 0,
    })
    return (res.docs as unknown as Array<Record<string, unknown>>)
      .map((d) => d.slug as string | undefined)
      .filter((s): s is string => Boolean(s))
  } catch {
    return []
  }
})
