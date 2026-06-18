import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, MessageCircle, Phone } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { getCompliance } from '@/lib/bonds-query'
import { getPayloadClient } from '@/lib/payload'

export const metadata: Metadata = {
  title: 'Thank you | Satyakii Finadvisors',
  robots: { index: false, follow: false },
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const FALLBACK_COPY = {
  headline: 'Thank you for your enquiry',
  subheading:
    'Our team will contact you within {{responseTimelineDays}} working days.',
  additionalMessage: '',
  whatsappLabel: 'Message on WhatsApp',
  callLabel: 'Call us',
  browseBondsLabel: 'Browse bonds',
  browseMFsLabel: 'Browse mutual funds',
  backHomeLabel: 'Back home',
}

const interpolate = (
  template: string,
  vars: Record<string, string | number>,
): string =>
  template.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_m, key: string) => {
    const v = vars[key]
    return v === undefined ? `{{${key}}}` : String(v)
  })

async function getBrand() {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({ slug: 'brand' })) as unknown as Record<
      string,
      unknown
    >
  } catch {
    return null
  }
}

async function getThankYouCopy() {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({ slug: 'legal-blocks' })) as unknown as {
      thankYouPage?: Partial<typeof FALLBACK_COPY>
    }
    return { ...FALLBACK_COPY, ...(lb.thankYouPage ?? {}) }
  } catch {
    return FALLBACK_COPY
  }
}

async function getLeadContext(leadId: string | undefined) {
  if (!leadId) return null
  try {
    const payload = await getPayloadClient()
    const lead = (await payload.findByID({
      collection: 'leads',
      id: leadId,
      depth: 0,
    })) as unknown as Record<string, unknown> | null
    return lead
  } catch {
    return null
  }
}

export default async function ThankYouPage({ searchParams }: Props) {
  const sp = await searchParams
  const leadId = typeof sp.leadId === 'string' ? sp.leadId : undefined

  const [brand, compliance, lead, copy] = await Promise.all([
    getBrand(),
    getCompliance(),
    getLeadContext(leadId),
    getThankYouCopy(),
  ])

  const timeline =
    (compliance as { grievanceOfficer?: { responseTimelineDays?: number } } | null)
      ?.grievanceOfficer?.responseTimelineDays ?? 2

  const phone = brand?.contactPhone as string | undefined
  const whatsapp = brand?.whatsappNumber as string | undefined
  const snapshot = lead?.sourceProductSnapshot as
    | { displayName?: string; title?: string }
    | undefined
  const productLabel =
    snapshot?.displayName || snapshot?.title || 'your enquiry'

  const waMessage = encodeURIComponent(
    `Hi, I just enquired about ${productLabel} on Satyakii Finadvisors.`,
  )

  const interpVars = { responseTimelineDays: timeline, productName: productLabel }
  const subheading = copy.subheading
    ? interpolate(copy.subheading, interpVars)
    : ''
  const additionalMessage = copy.additionalMessage
    ? interpolate(copy.additionalMessage, interpVars)
    : ''

  return (
    <Section pad="lg">
      <Container size="medium">
        <div className="flex justify-center">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
        </div>
        <h1 className="mt-4 text-center text-3xl font-semibold sm:text-4xl">
          {copy.headline}
        </h1>
        {subheading ? (
          <p className="mt-3 whitespace-pre-line text-center text-muted">
            {subheading}
          </p>
        ) : null}
        {additionalMessage ? (
          <p className="mt-3 whitespace-pre-line text-center text-sm text-muted">
            {additionalMessage}
          </p>
        ) : null}

        {whatsapp || phone ? (
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {whatsapp ? (
              <a
                href={`https://wa.me/${whatsapp}?text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-[var(--radius)] border border-emerald-500 bg-emerald-500 px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" />
                {copy.whatsappLabel}
              </a>
            ) : null}
            {phone ? (
              <a
                href={`tel:${phone}`}
                className="inline-flex items-center justify-center gap-2 rounded-[var(--radius)] border border-primary bg-primary px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                <Phone className="h-4 w-4" />
                {copy.callLabel} {phone}
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-sm">
          <Button variant="outline" href="/bonds">
            {copy.browseBondsLabel}
          </Button>
          <Button variant="outline" href="/mutual-funds">
            {copy.browseMFsLabel}
          </Button>
          <Link
            href="/"
            className="text-sm text-muted underline-offset-2 hover:text-primary hover:underline"
          >
            {copy.backHomeLabel}
          </Link>
        </div>
      </Container>
    </Section>
  )
}
