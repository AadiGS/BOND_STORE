import Link from 'next/link'

import { getPayloadClient } from '@/lib/payload'

import { AnnouncementBar } from './AnnouncementBar'
import { HeaderCtaButton } from './HeaderCtaButton'
import { MobileNav, type MobileNavItem } from './MobileNav'
import { Container } from '@/components/shared/Container'
import { Logo } from '@/components/shared/Logo'

type AnyRecord = Record<string, unknown>

type NavLinkLike = {
  label?: string | null
  linkType?: 'internal' | 'external' | null
  internalUrl?: string | null
  externalUrl?: string | null
  openInNewTab?: boolean | null
}

const resolveHref = (n: NavLinkLike | undefined | null): string => {
  if (!n) return '#'
  if (n.linkType === 'external' && n.externalUrl) return n.externalUrl
  return n.internalUrl ?? '#'
}

export async function Header() {
  let brand: AnyRecord = {}
  let header: AnyRecord = {}
  try {
    const payload = await getPayloadClient()
    brand = (await payload.findGlobal({ slug: 'brand' })) as unknown as AnyRecord
    header = (await payload.findGlobal({ slug: 'header' })) as unknown as AnyRecord
  } catch {
    // fall through with empty defaults
  }

  const rawNavItems = (header.navItems ?? []) as Array<
    NavLinkLike & { children?: NavLinkLike[] }
  >
  // Fallback if the Payload Header global hasn't been seeded — guarantees the
  // mobile menu and desktop nav are never empty.
  const FALLBACK_NAV: Array<NavLinkLike & { children?: NavLinkLike[] }> = [
    { label: 'Bonds', linkType: 'internal', internalUrl: '/bonds' },
    { label: 'Why Bonds', linkType: 'internal', internalUrl: '/why-bonds' },
    { label: 'Mutual Funds', linkType: 'internal', internalUrl: '/mutual-funds' },
    { label: 'Other Products', linkType: 'internal', internalUrl: '/products' },
    { label: 'Insights', linkType: 'internal', internalUrl: '/insights' },
    { label: 'Contact', linkType: 'internal', internalUrl: '/contact' },
  ]
  const navItems = rawNavItems.length > 0 ? rawNavItems : FALLBACK_NAV
  const ctaButton = header.ctaButton as
    | { enabled?: boolean; label?: string; link?: string }
    | undefined
  const announcementEnabled = Boolean(header.announcementEnabled)

  const mobileItems: MobileNavItem[] = navItems.map((n) => ({
    label: n.label ?? '',
    href: resolveHref(n),
    newTab: n.openInNewTab ?? false,
    children: (n.children ?? []).map((c) => ({
      label: c.label ?? '',
      href: resolveHref(c),
      newTab: c.openInNewTab ?? false,
    })),
  }))

  return (
    <>
      {announcementEnabled ? (
        <AnnouncementBar
          text={(header.announcementText as string | null) ?? null}
          link={(header.announcementLink as string | null) ?? null}
          bgColor={(header.announcementBgColor as string | null) ?? null}
          textColor={(header.announcementTextColor as string | null) ?? null}
          dismissible={(header.announcementDismissible as boolean | null) ?? true}
        />
      ) : null}

      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <Container>
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
            <Logo
              brandName={(brand.siteName as string | null) ?? null}
              logo={brand.logoLight as { url?: string; alt?: string } | undefined}
            />

            {/* Right-side cluster: nav links flush against the CTA button. */}
            <div className="flex flex-none items-center gap-3 md:gap-6">
              <nav aria-label="Primary" className="hidden md:block">
                <ul className="flex items-center gap-1">
                  {navItems.map((item, i) => {
                    const href = resolveHref(item)
                    const hasChildren =
                      Array.isArray(item.children) && item.children.length > 0
                    return (
                      <li key={i} className="relative group">
                        <Link
                          href={href}
                          target={item.openInNewTab ? '_blank' : undefined}
                          rel={
                            item.openInNewTab ? 'noopener noreferrer' : undefined
                          }
                          className="inline-flex items-center rounded px-3 py-2 text-sm font-medium text-foreground hover:text-primary"
                        >
                          {item.label}
                        </Link>
                        {hasChildren ? (
                          <ul className="invisible absolute right-0 top-full mt-1 min-w-[12rem] rounded-[var(--radius)] border border-border bg-background p-2 opacity-0 shadow-md transition group-hover:visible group-hover:opacity-100">
                            {(item.children as NavLinkLike[]).map((child, ci) => (
                              <li key={ci}>
                                <Link
                                  href={resolveHref(child)}
                                  target={
                                    child.openInNewTab ? '_blank' : undefined
                                  }
                                  rel={
                                    child.openInNewTab
                                      ? 'noopener noreferrer'
                                      : undefined
                                  }
                                  className="block rounded px-3 py-2 text-sm text-foreground hover:bg-primary/5"
                                >
                                  {child.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              </nav>

              <div className="flex items-center gap-2">
                {ctaButton?.enabled !== false ? (
                  <div className="hidden sm:block">
                    <HeaderCtaButton
                      href={ctaButton?.link || '/enquire'}
                      label={ctaButton?.label || 'Enquire Now'}
                    />
                  </div>
                ) : null}
                <MobileNav
                  items={mobileItems}
                  cta={
                    ctaButton?.enabled !== false
                      ? {
                          label: ctaButton?.label || 'Enquire Now',
                          href: ctaButton?.link || '/enquire',
                        }
                      : null
                  }
                />
              </div>
            </div>
          </div>
        </Container>
      </header>
    </>
  )
}
