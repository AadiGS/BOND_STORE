import Link from 'next/link'

import { Container } from '@/components/shared/Container'
import { Logo } from '@/components/shared/Logo'
import { SocialIcons } from '@/components/shared/SocialIcons'
import { getPayloadClient } from '@/lib/payload'

import { CompliancePostscript } from './CompliancePostscript'

type AnyRecord = Record<string, unknown>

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

  const columns =
    (footer.columns as Array<{
      heading?: string
      links?: Array<{ label?: string; url?: string; openInNewTab?: boolean }>
    }>) ?? []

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
        <div className="grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo
              brandName={brand.siteName as string | null}
              logo={brand.logoLight as { url?: string; alt?: string } | undefined}
            />
            {brand.tagline ? (
              <p className="mt-3 text-sm text-muted">
                {brand.tagline as string}
              </p>
            ) : null}
            {brand.contactEmail ? (
              <p className="mt-3 text-xs text-muted">
                {brand.contactEmail as string}
              </p>
            ) : null}
            {brand.contactPhone ? (
              <p className="text-xs text-muted">{brand.contactPhone as string}</p>
            ) : null}
            {brand.officeAddress ? (
              <p className="mt-2 whitespace-pre-line text-xs text-muted">
                {brand.officeAddress as string}
              </p>
            ) : null}
          </div>

          {columns.slice(0, 4).map((col, i) => (
            <div key={i}>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-foreground">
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

        <CompliancePostscript compliance={compliance} variant="footer" />

        <div className="flex flex-col gap-4 border-t border-border py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {legalLinks.map((link, i) => (
              <Link
                key={i}
                href={link.url ?? '#'}
                className="text-xs text-muted hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </div>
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

        <div className="border-t border-border py-4">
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
