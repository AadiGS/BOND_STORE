import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { MarketingFallback } from '@/components/shared/MarketingFallback'
import { getPageBySlug } from '@/lib/pages'
import { getSiteSettings } from '@/lib/site-settings'

// Always SSR — admin edits to the `pre-ipo` Page should appear without a redeploy.
export const dynamic = 'force-dynamic'

const SLUG = 'pre-ipo'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug(SLUG)
  if (!page) {
    return {
      title: 'Pre-IPO Equity | Satyakii Finadvisors',
      description:
        'Late-stage private equity access for accredited investors. Indicative terms only — illiquid, high ticket size, valuation risk.',
    }
  }
  return {
    title: page.metaTitle,
    description: page.metaDescription,
  }
}

export default async function PreIPOPage() {
  const settings = await getSiteSettings()
  if (!settings.preIPOPageEnabled) notFound()

  const page = await getPageBySlug(SLUG)
  if (page?.layout && page.layout.length > 0) {
    return <BlockRenderer layout={page.layout} />
  }

  return (
    <MarketingFallback
      eyebrow="Pre-IPO Equity"
      headline="Late-stage private equity, before listing"
      subheadline="Access to select pre-IPO opportunities for accredited investors. We help with due diligence, ticket sizing, and exit planning."
      bullets={[
        'High ticket size — typically ₹25 Lakh and above per opportunity.',
        'Illiquid until a listing event; expect 6–24 months lock-up, sometimes longer.',
        'Valuations are private and indicative; mark-to-market is not standardized.',
        'Suitable only for investors with capacity to absorb a full loss of capital.',
      ]}
      enquireType="other"
      footnote="Pre-IPO equity is a high-risk asset class. Past listings are not indicative of future outcomes. This is information only and not investment advice."
    />
  )
}
