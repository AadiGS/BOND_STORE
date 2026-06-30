import type { Metadata } from 'next'
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import Link from 'next/link'

import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contact | Satyakii Finadvisors',
  description:
    'Get in touch with Satyakii Finadvisors LLP. We respond to every enquiry within one business day.',
}

type Brand = {
  siteName?: string
  contactEmail?: string
  contactPhone?: string
  whatsappNumber?: string
  officeAddress?: string
  socialLinks?: {
    linkedin?: string
    twitter?: string
    instagram?: string
    facebook?: string
    youtube?: string
  }
}

async function getBrand(): Promise<Brand> {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({ slug: 'brand' })) as unknown as Brand
  } catch {
    return {}
  }
}

export default async function ContactPage() {
  const brand = await getBrand()

  // Normalise the WhatsApp number — strip non-digits for the wa.me link.
  const waDigits = (brand.whatsappNumber ?? '').replace(/[^\d]/g, '')
  const waHref = waDigits ? `https://wa.me/${waDigits}` : undefined

  const telHref = brand.contactPhone
    ? `tel:${brand.contactPhone.replace(/[^+\d]/g, '')}`
    : undefined

  // Google Maps embed query — built from the office address so admin edits
  // automatically update the map.
  const mapsQuery = brand.officeAddress
    ? encodeURIComponent(brand.officeAddress.replace(/\n/g, ', '))
    : null
  const mapsEmbedSrc = mapsQuery
    ? `https://www.google.com/maps?q=${mapsQuery}&output=embed`
    : null
  const mapsLinkHref = mapsQuery
    ? `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`
    : null

  return (
    <>
      {/* ───────────────── Header ───────────────── */}
      <Section pad="md" className="bg-gradient-to-br from-primary/[0.06] via-background to-background">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> / Contact
          </nav>
          <h1 className="mt-3 font-fraunces text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
            Get in touch
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">
            We respond to every enquiry within one business day. Reach us
            on the channel you prefer.
          </p>
        </Container>
      </Section>

      {/* ───────────────── Contact cards + map ───────────────── */}
      <Section pad="md">
        <Container>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
            {/* Contact details */}
            <div className="space-y-4">
              {brand.officeAddress ? (
                <div className="rounded-2xl border border-border bg-background p-5 transition hover:border-primary/40 hover:shadow-md">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        Office
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground">
                        {brand.officeAddress}
                      </p>
                      {mapsLinkHref ? (
                        <a
                          href={mapsLinkHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Open in Google Maps <ArrowRight className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              {brand.contactEmail ? (
                <a
                  href={`mailto:${brand.contactEmail}`}
                  className="group block rounded-2xl border border-border bg-background p-5 transition hover:border-primary/40 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-primary/[0.08] text-primary transition group-hover:bg-primary group-hover:text-white">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        Email
                      </p>
                      <p className="mt-1 break-all text-sm font-medium text-foreground group-hover:text-primary">
                        {brand.contactEmail}
                      </p>
                    </div>
                  </div>
                </a>
              ) : null}

              {telHref ? (
                <a
                  href={telHref}
                  className="group block rounded-2xl border border-border bg-background p-5 transition hover:border-primary/40 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-primary/[0.08] text-primary transition group-hover:bg-primary group-hover:text-white">
                      <Phone className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        Phone
                      </p>
                      <p className="mt-1 text-sm font-medium text-foreground group-hover:text-primary">
                        {brand.contactPhone}
                      </p>
                    </div>
                  </div>
                </a>
              ) : null}

              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block rounded-2xl border border-border bg-background p-5 transition hover:border-primary/40 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-primary/[0.08] text-primary transition group-hover:bg-primary group-hover:text-white">
                      <MessageCircle className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        WhatsApp
                      </p>
                      <p className="mt-1 text-sm font-medium text-foreground group-hover:text-primary">
                        Click-to-chat ·{' '}
                        <span className="text-muted">
                          {brand.whatsappNumber}
                        </span>
                      </p>
                    </div>
                  </div>
                </a>
              ) : null}
            </div>

            {/* Map */}
            <div className="overflow-hidden rounded-2xl border border-border bg-foreground/[0.02]">
              {mapsEmbedSrc ? (
                <iframe
                  title="Office location"
                  src={mapsEmbedSrc}
                  className="h-full min-h-[24rem] w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full min-h-[18rem] items-center justify-center p-8 text-center">
                  <p className="text-sm text-muted">
                    Office address not configured. Add an address in
                    Admin → Brand to display the map here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Container>
      </Section>

      {/* ───────────────── Email CTA ───────────────── */}
      <Section pad="md" className="bg-primary text-white">
        <Container size="medium">
          <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-[1fr_auto] sm:gap-10">
            <div>
              <h2 className="font-fraunces text-2xl font-semibold leading-tight sm:text-3xl">
                Prefer email?
              </h2>
              <p className="mt-2 text-sm text-white/85 sm:text-base">
                Drop us a line — we&rsquo;ll get back the same day.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button href="/enquire" variant="inverted" size="lg">
                Enquire Now <ArrowRight className="h-4 w-4" />
              </Button>
              {brand.contactEmail ? (
                <Button
                  href={`mailto:${brand.contactEmail}`}
                  size="lg"
                  className="border-white/40 bg-transparent text-white hover:bg-white/10"
                >
                  Email us
                </Button>
              ) : null}
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
