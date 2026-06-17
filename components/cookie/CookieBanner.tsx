'use client'

import { Settings } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { useCookieConsent } from './cookie-consent-context'
import { CookieSettingsModal } from './CookieSettingsModal'

type Props = {
  bannerText: string
  acceptAllLabel: string
  rejectAllLabel: string
  customizeLabel: string
  saveLabel: string
}

export function CookieBanner({
  bannerText,
  acceptAllLabel,
  rejectAllLabel,
  customizeLabel,
  saveLabel,
}: Props) {
  const { choice, hydrated, setSettingsOpen, acceptAll, rejectAll } =
    useCookieConsent()

  const hasChoice = choice !== null
  const showBanner = hydrated && !hasChoice

  return (
    <>
      {showBanner ? (
        <div
          role="region"
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-[90] border-t border-border bg-background p-4 shadow-lg sm:p-6"
        >
          <div className="mx-auto flex max-w-[80rem] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-foreground">{bannerText}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" size="sm" onClick={rejectAll}>
                {rejectAllLabel}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSettingsOpen(true)}
              >
                {customizeLabel}
              </Button>
              <Button variant="outline" size="sm" onClick={acceptAll}>
                {acceptAllLabel}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Floating gear once a choice has been made */}
      {hydrated && hasChoice ? (
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Open cookie settings"
          className="fixed bottom-4 left-4 z-[80] inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted shadow hover:text-primary"
        >
          <Settings className="h-4 w-4" />
        </button>
      ) : null}

      <CookieSettingsModal
        bannerText={bannerText}
        labels={{ acceptAllLabel, rejectAllLabel, customizeLabel, saveLabel }}
      />
    </>
  )
}
