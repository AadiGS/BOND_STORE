'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'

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

export function MobileNav({ items, cta }: Props) {
  const [open, setOpen] = useState(false)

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
        className="inline-flex h-9 w-9 items-center justify-center rounded text-foreground hover:bg-foreground/5 md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[95] flex md:hidden"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            aria-label="Close menu overlay"
            onClick={() => setOpen(false)}
            className="grow bg-black/40"
          />
          <div className="flex h-full w-[85%] max-w-sm flex-col overflow-y-auto bg-background p-6">
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded text-foreground hover:bg-foreground/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4">
              <ul className="space-y-1">
                {items.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      target={item.newTab ? '_blank' : undefined}
                      rel={item.newTab ? 'noopener noreferrer' : undefined}
                      onClick={() => setOpen(false)}
                      className="block rounded px-3 py-2 text-base font-medium hover:bg-foreground/5"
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
                              className="block rounded px-3 py-2 text-sm text-muted hover:bg-foreground/5"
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
              {cta ? (
                <div className="mt-6">
                  <Button href={cta.href} className="w-full">
                    {cta.label}
                  </Button>
                </div>
              ) : null}
            </nav>
          </div>
        </div>
      ) : null}
    </>
  )
}
