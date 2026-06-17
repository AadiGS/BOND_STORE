import type { Metadata } from 'next'

import { LegalPage } from '@/components/shared/LegalPage'
import { getPageBySlug } from '@/lib/pages'
import { getPayloadClient } from '@/lib/payload'

const SLUG = 'privacy-policy'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug(SLUG)
  return {
    title: page?.metaTitle ?? 'Privacy Policy | Satyakii Finadvisors',
    description: page?.metaDescription,
  }
}

async function getGrievanceEmail(): Promise<string | null> {
  try {
    const payload = await getPayloadClient()
    const c = (await payload.findGlobal({ slug: 'compliance' })) as {
      grievanceOfficer?: { email?: string }
    }
    return c.grievanceOfficer?.email ?? null
  } catch {
    return null
  }
}

export default async function PrivacyPolicyPage() {
  const email = await getGrievanceEmail()
  const fallback = (
    <p>
      We are updating our privacy policy. For any privacy-related concerns,
      please contact us
      {email ? (
        <>
          {' '}
          at{' '}
          <a
            className="underline hover:text-primary"
            href={`mailto:${email}`}
          >
            {email}
          </a>
          .
        </>
      ) : (
        '.'
      )}
    </p>
  )
  return (
    <LegalPage slug={SLUG} title="Privacy Policy" fallbackBody={fallback} />
  )
}
