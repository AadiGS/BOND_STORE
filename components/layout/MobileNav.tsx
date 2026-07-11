'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { Button } from '@/components/ui/button'
import { trackEvent } from '@/lib/analytics'

export type MobileNavItem = {
  label: string
  href: string
  newTab?: boolean
  children?: Array<{ label: string; href: string; newTab?: boolean }>
}

type Props = {
  items: MobileNavItem[]
  cta?: { label: string; href: string } | null
}

// Hardcoded last-resort fallback so the drawer is never empty even if both
// the Payload Header global and the parent's fallback list ever come back
// empty (e.g. during the very first render of a fresh dev server).
const SAFETY_NET_ITEMS: MobileNavItem[] = [
  { label: 'Bonds', href: '/bonds' },
  { label: 'Why Bonds', href: '/why-bonds' },
  { label: 'Mutual Funds', href: '/mutual-funds' },
  { label: 'Other Products', href: '/products' },
  { label: 'Insights', href: '/insights' },
  { label: 'Contact', href: '/contact' },
]

export function MobileNav({ items, cta }: Props) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const renderItems = items.length > 0 ? items : SAFETY_NET_ITEMS

  // Mount flag — createPortal needs document.body, which is only available
  // after the client has mounted. SSR returns null on the portal until then.
  useEffect(() => {
    setMounted(true)
  }, [])

  // Lock body scroll when open.
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = ''
      }
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-primary bg-primary text-white shadow-sm transition hover:opacity-90 md:hidden"
      >
        <Menu className="h-5 w-5" strokeWidth={2.5} />
      </button>

      {/* Drawer renders through a portal at document.body so its `fixed`
          positioning is relative to the viewport, NOT to the Header's
          `backdrop-blur` containing block. Without the portal, the drawer
          would be clipped to the 64px header height and the nav items would
          appear cut off. */}
      {open && mounted
        ? createPortal(
            <div
              className="fixed inset-0 z-[95] md:hidden"
              role="dialog"
              aria-modal="true"
            >
              {/* Backdrop — covers the entire viewport, dismisses on tap. */}
              <button
                type="button"
                aria-label="Close menu overlay"
                onClick={() => setOpen(false)}
                className="absolute inset-0 bg-black/50"
              />
              {/* Drawer panel — absolutely positioned to the right edge so its
                  height is guaranteed regardless of any flex / stretch quirks. */}
              <aside className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col overflow-y-auto border-l border-border bg-background shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                Menu
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4">
              <ul className="space-y-1">
                {renderItems.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      target={item.newTab ? '_blank' : undefined}
                      rel={item.newTab ? 'noopener noreferrer' : undefined}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-3 py-2.5 text-base font-medium text-foreground hover:bg-primary/5 hover:text-primary"
                    >
                      {item.label}
                    </Link>
                    {item.children && item.children.length > 0 ? (
                      <ul className="ml-3 mt-1 space-y-1 border-l border-border pl-3">
                        {item.children.map((child) => (
                          <li key={child.label}>
                            <Link
                              href={child.href}
                              target={child.newTab ? '_blank' : undefined}
                              rel={
                                child.newTab ? 'noopener noreferrer' : undefined
                              }
                              onClick={() => setOpen(false)}
                              className="block rounded px-3 py-2 text-sm text-muted hover:bg-foreground/5 hover:text-primary"
                            >
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </nav>
            {cta ? (
              <div className="border-t border-border px-5 py-4">
                <Button
                  href={cta.href}
                  className="w-full"
                  onClick={() => {
                    setOpen(false)
                    trackEvent('enquire_click', { cta_location: 'mobile_nav' })
                  }}
                >
                  {cta.label}
                </Button>
              </div>
            ) : null}
          </aside>
        </div>,
            document.body,
          )
        : null}
    </>
  )
}
