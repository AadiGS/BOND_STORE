/**
 * /about — custom-coded marketing page (server component route).
 *
 * Reads Brand + Compliance globals at request time and hands them to the
 * standalone AboutPage component. The Pages collection entry with slug
 * 'about' is preserved for reference but no longer drives this route — see
 * docs/admin-guide.md.
 */

import type { Metadata } from 'next'

import {
  AboutPage,
  type AboutBrand,
  type AboutCompliance,
} from '@/components/marketing/AboutPage'
import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title:
    'About Saaransh Sonie — 22 years in fixed income | Satyakii Finadvisors',
  description:
    'Saaransh Sonie has been advising families on bonds, mutual funds, and structured fixed-income products since 2002. Satyakii Finadvisors LLP is the firm he formed in October 2024 to give that 14-year independent practice its own structure.',
  alternates: { canonical: '/about' },
}

async function getGlobals(): Promise<{
  brand: AboutBrand
  compliance: AboutCompliance
}> {
  try {
    const payload = await getPayloadClient()
    const [brand, compliance] = await Promise.all([
      payload.findGlobal({ slug: 'brand' }) as Promise<unknown>,
      payload.findGlobal({ slug: 'compliance' }) as Promise<unknown>,
    ])
    return {
      brand: (brand ?? {}) as AboutBrand,
      compliance: (compliance ?? {}) as AboutCompliance,
    }
  } catch {
    return { brand: {}, compliance: {} }
  }
}

export default async function AboutRoute() {
  const { brand, compliance } = await getGlobals()

  // Person JSON-LD — describes Saaransh as the practice's founder.
  // worksFor cross-references the Organization from seo-defaults JSON-LD, but
  // we inline the org details here so the Person node is self-contained.
  const personLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Saaransh Sonie',
    jobTitle: 'Founder, Satyakii Finadvisors LLP',
    worksFor: {
      '@type': 'Organization',
      name: 'Satyakii Finadvisors LLP',
      legalName: 'Satyakii Finadvisors LLP',
      foundingDate: '2024-10',
    },
    alumniOf: [
      { '@type': 'Organization', name: 'HSBC' },
      { '@type': 'Organization', name: 'JM Financial' },
      { '@type': 'Organization', name: 'ING Vysya Bank' },
      { '@type': 'Organization', name: 'Motilal Oswal' },
    ],
    hasCredential: [
      {
        '@type': 'EducationalOccupationalCredential',
        credentialCategory: 'degree',
        name: 'MMS, Finance with Marketing',
      },
      {
        '@type': 'EducationalOccupationalCredential',
        credentialCategory: 'certification',
        name: 'NISM Mutual Fund Advisor (Series V-A)',
      },
    ],
    knowsAbout: [
      'Fixed income',
      'Government bonds',
      'Secured corporate bonds',
      'Mutual funds',
      'Advisory for HNI families',
      'Structured fixed-income products',
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        // Inline JSON-LD: safe because the object is fully server-controlled.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }}
      />
      <AboutPage brand={brand} compliance={compliance} />
    </>
  )
}
