import type { Metadata } from 'next'
import Link from 'next/link'

import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

export const metadata: Metadata = {
  title: 'Enquire | Satyakii Finadvisors',
  description: 'Send us an enquiry — we respond within one business day.',
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function EnquirePage({ searchParams }: Props) {
  const sp = await searchParams
  const productSlug = typeof sp.product === 'string' ? sp.product : undefined
  const productType = typeof sp.type === 'string' ? sp.type : undefined
  return (
    <Section pad="lg">
      <Container size="medium">
        <h1 className="text-3xl font-semibold sm:text-4xl">Enquire</h1>
        <p className="mt-2 text-muted">
          Enquiry form coming soon. In the meantime, please email or call us —
          contact details are in the footer.
        </p>

        {productSlug ? (
          <div className="mt-6 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-sm">
            <p className="text-xs uppercase tracking-wider text-muted">
              You were enquiring about
            </p>
            <p className="mt-1 font-medium">
              {productType === 'bond' ? 'Bond' : productType === 'mf' ? 'Mutual Fund' : 'Product'}:{' '}
              <span className="font-mono">{productSlug}</span>
            </p>
            <p className="mt-3 text-xs text-muted">
              We&apos;ll attach this reference automatically when the form is
              live. Until then, please mention the product slug above when you
              email us.
            </p>
          </div>
        ) : null}

        <div className="mt-8">
          <Link href="/" className="text-sm font-medium text-primary hover:underline">
            ← Back to home
          </Link>
        </div>
      </Container>
    </Section>
  )
}
