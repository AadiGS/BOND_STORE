import type { Metadata } from 'next'

import { LegalPage } from '@/components/shared/LegalPage'
import { getPageBySlug } from '@/lib/pages'

const SLUG = 'terms'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug(SLUG)
  return {
    title: page?.metaTitle ?? 'Terms of Service | Satyakii Finadvisors',
    description: page?.metaDescription,
  }
}

export default function TermsPage() {
  return (
    <LegalPage
      slug={SLUG}
      title="Terms of Service"
      fallbackBody={
        <p>
          Our terms of service are being finalized. Please contact us with any
          questions in the meantime.
        </p>
      }
    />
  )
}
