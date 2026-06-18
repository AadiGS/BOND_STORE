import type { Metadata } from 'next'
import { CheckCircle2, Clock, Phone, ShieldCheck } from 'lucide-react'

import { EnquiryForm } from '@/components/lead/EnquiryForm'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { getCompliance } from '@/lib/bonds-query'
import { getConsentLabels, resolveEnquiryProduct } from '@/lib/enquiry-labels'
import { getPayloadClient } from '@/lib/payload'

export const metadata: Metadata = {
  title: 'Enquire | Satyakii Finadvisors',
  description: 'Send us an enquiry — we respond within one business day.',
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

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

export default async function EnquirePage({ searchParams }: Props) {
  const sp = await searchParams
  const slug = typeof sp.product === 'string' ? sp.product : undefined
  const type = typeof sp.type === 'string' ? sp.type : undefined

  const [consentLabels, product, brand, compliance] = await Promise.all([
    getConsentLabels(),
    resolveEnquiryProduct(type, slug),
    getBrand(),
    getCompliance(),
  ])

  const timeline =
    (compliance as { grievanceOfficer?: { responseTimelineDays?: number } } | null)
      ?.grievanceOfficer?.responseTimelineDays ?? null

  return (
    <>
      <Section pad="md">
        <Container size="medium">
          <h1 className="text-3xl font-semibold sm:text-4xl">Enquire</h1>
          <p className="mt-2 text-muted">
            Share a few details and we&apos;ll get back to you. All yields and
            prices are indicative; we&apos;ll walk you through what fits your
            situation.
          </p>
          {product.displayName ? (
            <p className="mt-3 text-sm">
              Enquiring about{' '}
              <strong className="text-foreground">{product.displayName}</strong>
            </p>
          ) : null}
          <div className="mt-6 rounded-[var(--radius)] border border-border bg-background p-5 sm:p-6">
            <EnquiryForm
              defaultProductType={product.type}
              defaultProductSlug={product.slug}
              defaultProductDisplayName={product.displayName}
              consentLabels={consentLabels}
            />
          </div>
        </Container>
      </Section>

      <Section pad="md" className="border-t border-border bg-foreground/[0.02]">
        <Container size="medium">
          <h2 className="text-lg font-semibold">Why enquire?</h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <li className="flex items-start gap-3 rounded-[var(--radius)] border border-border bg-background p-4 text-sm">
              <Clock className="mt-0.5 h-5 w-5 text-primary" />
              <span>
                We respond within{' '}
                {timeline ? `${timeline} working day${timeline === 1 ? '' : 's'}` : 'one business day'}.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-[var(--radius)] border border-border bg-background p-4 text-sm">
              <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
              <span>
                No spam, no aggressive selling — just clear, indicative
                information.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-[var(--radius)] border border-border bg-background p-4 text-sm">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-primary" />
              <span>
                Transactions are executed offline through the principal broker.
                Your details stay with us.
              </span>
            </li>
          </ul>
          {brand?.contactPhone || brand?.whatsappNumber ? (
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-muted">
              <Phone className="h-4 w-4" />
              <span>Prefer to call?</span>
              {brand?.contactPhone ? (
                <a
                  href={`tel:${brand.contactPhone as string}`}
                  className="font-medium text-primary hover:underline"
                >
                  {brand.contactPhone as string}
                </a>
              ) : null}
              {brand?.whatsappNumber ? (
                <a
                  href={`https://wa.me/${brand.whatsappNumber as string}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary hover:underline"
                >
                  WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}
        </Container>
      </Section>
    </>
  )
}
