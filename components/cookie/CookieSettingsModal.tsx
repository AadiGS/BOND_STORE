'use client'

import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'

import { useCookieConsent } from './cookie-consent-context'

type Labels = {
  customizeLabel: string
  saveLabel: string
  acceptAllLabel: string
  rejectAllLabel: string
}

type Props = {
  bannerText: string
  labels: Labels
}

export function CookieSettingsModal({ bannerText, labels }: Props) {
  const { choice, settingsOpen, setSettingsOpen, save, acceptAll, rejectAll } =
    useCookieConsent()
  const [analytics, setAnalytics] = useState<boolean>(false)
  const [marketing, setMarketing] = useState<boolean>(false)

  useEffect(() => {
    if (settingsOpen) {
      setAnalytics(choice?.analytics ?? false)
      setMarketing(choice?.marketing ?? false)
    }
  }, [settingsOpen, choice])

  if (!settingsOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cookie-settings-title"
    >
      <div className="w-full max-w-lg rounded-[var(--radius)] border border-border bg-background p-6 shadow-lg">
        <h2
          id="cookie-settings-title"
          className="text-xl font-semibold"
        >
          Cookie preferences
        </h2>
        <p className="mt-2 text-sm text-muted">{bannerText}</p>

        <div className="mt-6 space-y-4">
          <CategoryRow
            title="Strictly necessary"
            description="Required for the site to function (page loads, security). Always on."
            checked
            disabled
            onChange={() => undefined}
          />
          <CategoryRow
            title="Analytics"
            description="Helps us understand how visitors use the site so we can improve it. Off by default."
            checked={analytics}
            onChange={setAnalytics}
          />
          <CategoryRow
            title="Marketing"
            description="Used for ads relevance and conversion tracking. Off by default."
            checked={marketing}
            onChange={setMarketing}
          />
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" onClick={() => setSettingsOpen(false)}>
            Cancel
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={rejectAll}>
              {labels.rejectAllLabel}
            </Button>
            <Button variant="outline" onClick={acceptAll}>
              {labels.acceptAllLabel}
            </Button>
            <Button onClick={() => save(analytics, marketing)}>
              {labels.saveLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CategoryRow({
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded border-border accent-primary"
      />
      <div className="text-sm">
        <div className="font-medium text-foreground">{title}</div>
        <div className="mt-0.5 text-muted">{description}</div>
      </div>
    </label>
  )
}
