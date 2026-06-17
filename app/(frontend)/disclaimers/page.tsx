import type { Metadata } from 'next'

import { LegalPage } from '@/components/shared/LegalPage'
import { getPageBySlug } from '@/lib/pages'

const SLUG = 'disclaimers'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug(SLUG)
  return {
    title: page?.metaTitle ?? 'Disclaimers | Satyakii Finadvisors',
    description: page?.metaDescription,
  }
}

export default function DisclaimersPage() {
  return (
    <LegalPage
      slug={SLUG}
      title="Disclaimers"
      fallbackBody={
        <p>
          All prices, yields and returns shown on this site are indicative,
          sourced as of the previous trading day and subject to change. Nothing
          on this site is investment advice. Investments are subject to risks
          including credit risk and market risk. Please read all
          offer-related documents carefully.
        </p>
      }
    />
  )
}
