import type { Metadata } from 'next'

import { LegalPage } from '@/components/shared/LegalPage'
import { getPageBySlug } from '@/lib/pages'

const SLUG = 'grievance-redressal'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug(SLUG)
  return {
    title: page?.metaTitle ?? 'Grievance Redressal | Satyakii Finadvisors',
    description: page?.metaDescription,
  }
}

export default function GrievanceRedressalPage() {
  return (
    <LegalPage
      slug={SLUG}
      title="Grievance Redressal"
      fallbackBody={
        <p>
          Investor grievances are addressed by our Grievance Officer (contact
          details below). If your concern is not resolved within the stated
          timeline, you may escalate per the escalation path noted below.
        </p>
      }
    />
  )
}
