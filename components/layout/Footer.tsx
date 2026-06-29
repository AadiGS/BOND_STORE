import { Mail, MapPin, Phone } from 'lucide-react'
import Link from 'next/link'

import { Container } from '@/components/shared/Container'
import { Logo } from '@/components/shared/Logo'
import { SocialIcons } from '@/components/shared/SocialIcons'
import { getPayloadClient } from '@/lib/payload'

import { CompliancePostscript } from './CompliancePostscript'

type AnyRecord = Record<string, unknown>

/**
 * Vertical stack of brand details (tagline, email, phone, address) shared
 * between the with-columns and no-columns footer layouts. Each contact
 * line is a labelled row with icon + clickable mailto / tel.
 */
function BrandDetails({ brand }: { brand: AnyRecord }) {
  const tagline = brand.tagline as string | undefined
  const email = brand.contactEmail as string | undefined
  const phone = brand.contactPhone as string | undefined
  const address = brand.officeAddress as string | undefined
  return (
    <div className="mt-4 space-y-3 text-sm text-muted">
      {tagline ? (
        <p className="font-fraunces text-base italic text-foreground/80">
          {tagline}
        </p>
      ) : null}
      {email ? (
        <a
          href={`mailto:${email}`}
          className="group flex items-center gap-2 text-muted hover:text-primary"
        >
          <Mail className="h-4 w-4 flex-none text-primary/70 group-hover:text-primary" />
          <span className="break-all">{email}</span>
        </a>
      ) : null}
      {phone ? (
        <a
          href={`tel:${phone.replace(/[^+\d]/g, '')}`}
          className="group flex items-center gap-2 text-muted hover:text-primary"
        >
          <Phone className="h-4 w-4 flex-none text-primary/70 group-hover:text-primary" />
          <span>{phone}</span>
        </a>
      ) : null}
      {address ? (
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 flex-none text-primary/70" />
          <span className="whitespace-pre-line text-xs leading-relaxed">
            {address}
          </span>
        </p>
      ) : null}
    </div>
  )
}

export async function Footer() {
  let brand: AnyRecord = {}
  let footer: AnyRecord = {}
  let compliance: AnyRecord | null = null
  try {
    const payload = await getPayloadClient()
    brand = (await payload.findGlobal({ slug: 'brand' })) as unknown as AnyRecord
    footer = (await payload.findGlobal({ slug: 'footer' })) as unknown as AnyRecord
    compliance = (await payload.findGlobal({
      slug: 'compliance',
    })) as unknown as AnyRecord
  } catch {
    // fall through
  }

  const columns = (
    (footer.columns as Array<{
      heading?: string
      links?: Array<{ label?: string; url?: string; openInNewTab?: boolean }>
    }>) ?? []
  ).filter(
    (col) =>
      col?.heading &&
      Array.isArray(col.links) &&
      col.links.some((l) => l?.label),
  )

  const legalLinks =
    (footer.legalLinks as Array<{ label?: string; url?: string }>) ?? []

  const copyrightText =
    (footer.copyrightText as string | null) ??
    '© Satyakii Finadvisors LLP. All rights reserved.'
  const additionalText = footer.additionalText as string | null
  const showSocialIcons = footer.showSocialIcons !== false

  return (
    <footer className="border-t border-border bg-foreground/[0.02]">
      <Container>
        {/* Top brand+nav band — only shows the nav grid when there are
         * actually columns to render. Otherwise the brand block is centred
         * on its own so there's no awkward dead space to its right. */}
        {columns.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <Logo
                brandName={brand.siteName as string | null}
                logo={
                  brand.logoLight as { url?: string; alt?: string } | undefined
                }
              />
              <BrandDetails brand={brand} />
            </div>

            {columns.slice(0, 4).map((col, i) => (
              <div key={i}>
                <h4 className="text-[0.7rem] font-semibold uppercase tracking-wider text-foreground">
                  {col.heading}
                </h4>
                <ul className="mt-3 space-y-2">
                  {(col.links ?? []).map((link, li) => (
                    <li key={li}>
                      <Link
                        href={link.url ?? '#'}
                        target={link.openInNewTab ? '_blank' : undefined}
                        rel={
                          link.openInNewTab ? 'noopener noreferrer' : undefined
                        }
                        className="text-sm text-muted hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10">
            <Logo
              brandName={brand.siteName as string | null}
              logo={
                brand.logoLight as { url?: string; alt?: string } | undefined
              }
            />
            <div className="mt-8 max-w-md">
              <h4 className="text-[0.7rem] font-semibold uppercase tracking-wider text-foreground">
                Get in touch
              </h4>
              <BrandDetails brand={brand} />
            </div>
          </div>
        )}

        <CompliancePostscript compliance={compliance} variant="footer" />

        <div className="flex flex-col items-center gap-4 border-t border-border py-6">
          <nav
            aria-label="Legal"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
          >
            {legalLinks.map((link, i) => (
              <Link
                key={i}
                href={link.url ?? '#'}
                className="text-xs text-muted hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          {showSocialIcons ? (
            <SocialIcons
              social={
                (brand.socialLinks as
                  | {
                      linkedin?: string
                      twitter?: string
                      instagram?: string
                      facebook?: string
                      youtube?: string
                    }
                  | undefined) ?? null
              }
            />
          ) : null}
        </div>

        <div className="border-t border-border py-4 text-center">
          <p className="text-xs text-muted">{copyrightText}</p>
          {additionalText ? (
            <p className="mt-1 whitespace-pre-line text-xs text-muted">
              {additionalText}
            </p>
          ) : null}
        </div>
      </Container>
    </footer>
  )
}
