import { cache } from 'react'

import { getPayloadClient } from './payload'

export type SiteSettings = {
  mutualFundsListingEnabled: boolean
  otherProductsListingEnabled: boolean
  preIPOPageEnabled: boolean
  insightsEnabled: boolean
  featuredBlocksRenderMF: boolean
  featuredBlocksRenderOtherProducts: boolean
  showMutualFundsInNav: boolean
  showPreIPOInNav: boolean
  showMoreProductsInNav: boolean
  moreProductsNavLabel: string
}

const DEFAULTS: SiteSettings = {
  mutualFundsListingEnabled: false,
  otherProductsListingEnabled: false,
  preIPOPageEnabled: false, // deprecated Phase 13: /pre-ipo redirects to /products
  insightsEnabled: true,
  featuredBlocksRenderMF: false,
  featuredBlocksRenderOtherProducts: false,
  showMutualFundsInNav: true,
  showPreIPOInNav: false, // deprecated Phase 13
  showMoreProductsInNav: true,
  moreProductsNavLabel: 'Other Products',
}

/**
 * Fetches the Site Settings global. Falls back to safe defaults silently so
 * page renders never break on a missing global / DB blip. React.cache wraps it
 * so the same request only hits the DB once.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const payload = await getPayloadClient()
    const raw = (await payload.findGlobal({
      slug: 'site-settings',
    })) as unknown as Partial<SiteSettings>
    return { ...DEFAULTS, ...raw }
  } catch {
    return DEFAULTS
  }
})
