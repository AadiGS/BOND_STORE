'use client'

import { X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

type Props = {
  text?: string | null
  link?: string | null
  bgColor?: string | null
  textColor?: string | null
  dismissible?: boolean | null
}

const DISMISS_KEY = 'announcement-dismissed-v1'

export function AnnouncementBar({
  text,
  link,
  bgColor,
  textColor,
  dismissible,
}: Props) {
  const [dismissed, setDismissed] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(DISMISS_KEY)
      if (stored === (text ?? '')) {
        setDismissed(true)
      }
    } catch {
      // ignore
    }
    setHydrated(true)
  }, [text])

  if (!text) return null
  if (hydrated && dismissed) return null

  const onDismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, text)
    } catch {
      // ignore
    }
    setDismissed(true)
  }

  return (
    <div
      style={{
        background: bgColor ?? 'var(--theme-primary)',
        color: textColor ?? '#FFFFFF',
      }}
      className="w-full text-sm"
    >
      <div className="mx-auto flex max-w-[80rem] items-center justify-center gap-3 px-4 py-2">
        {link ? (
          <Link href={link} className="underline-offset-2 hover:underline">
            {text}
          </Link>
        ) : (
          <span>{text}</span>
        )}
        {dismissible !== false ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss announcement"
            className="ml-2 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  )
}
