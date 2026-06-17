import type { Metadata } from 'next'

import { LegalPage } from '@/components/shared/LegalPage'
import { getPageBySlug } from '@/lib/pages'

const SLUG = 'cookie-policy'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug(SLUG)
  return {
    title: page?.metaTitle ?? 'Cookie Policy | Satyakii Finadvisors',
    description: page?.metaDescription,
  }
}

export default function CookiePolicyPage() {
  return (
    <LegalPage
      slug={SLUG}
      title="Cookie Policy"
      fallbackBody={
        <p>
          We use cookies to enhance your experience, analyze traffic, and
          personalize content. You can change your preferences anytime using
          the Cookie Settings button at the bottom-left of any page.
        </p>
      }
    />
  )
}
