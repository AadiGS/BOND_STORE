import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

export const metadata: Metadata = {
  title: 'Unsubscribed | Satyakii Finadvisors',
  robots: { index: false, follow: false },
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function UnsubscribedPage({ searchParams }: Props) {
  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : 'ok'

  const isOk = status === 'ok'
  const headline = isOk
    ? "You're unsubscribed from marketing updates"
    : status === 'invalid'
      ? 'This unsubscribe link is invalid'
      : status === 'mismatch'
        ? 'This unsubscribe link does not match a known lead'
        : 'Unsubscribe failed'
  const subline = isOk
    ? "We've also stopped WhatsApp updates. We may still contact you about your original enquiry — let us know in writing if you'd like to withdraw that too."
    : 'Please contact us directly using the details in the site footer and we will action your withdrawal manually.'

  return (
    <Section pad="lg">
      <Container size="medium">
        <div className="flex justify-center">
          <div
            className={`grid h-14 w-14 place-items-center rounded-full ${
              isOk
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isOk ? (
              <CheckCircle2 className="h-7 w-7" />
            ) : (
              <AlertCircle className="h-7 w-7" />
            )}
          </div>
        </div>
        <h1 className="mt-4 text-center text-3xl font-semibold sm:text-4xl">
          {headline}
        </h1>
        <p className="mt-3 text-center text-muted">{subline}</p>
        <div className="mt-8 flex justify-center">
          <Link
            href="/"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to home
          </Link>
        </div>
      </Container>
    </Section>
  )
}
