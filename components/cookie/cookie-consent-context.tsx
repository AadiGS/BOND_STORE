'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ConsentChoice = {
  analytics: boolean
  marketing: boolean
  version: 1
  timestamp: string
}

type Ctx = {
  /** null = no choice yet (banner should display) */
  choice: ConsentChoice | null
  /** true once we've read localStorage on mount; SSR is always false. */
  hydrated: boolean
  /** Whether the settings modal is currently open. */
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  save: (analytics: boolean, marketing: boolean) => void
  acceptAll: () => void
  rejectAll: () => void
}

const STORAGE_KEY = 'cookie-consent-v1'

const CookieConsentContext = createContext<Ctx | null>(null)

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ConsentChoice | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as ConsentChoice
        if (parsed && parsed.version === 1) {
          setChoice(parsed)
        }
      }
    } catch {
      // ignore; treat as no choice
    }
    setHydrated(true)
  }, [])

  const persist = useCallback((c: ConsentChoice) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(c))
    } catch {
      // ignore
    }
    setChoice(c)
  }, [])

  const save = useCallback(
    (analytics: boolean, marketing: boolean) => {
      persist({
        analytics,
        marketing,
        version: 1,
        timestamp: new Date().toISOString(),
      })
      setSettingsOpen(false)
    },
    [persist],
  )

  const value = useMemo<Ctx>(
    () => ({
      choice,
      hydrated,
      settingsOpen,
      setSettingsOpen,
      save,
      acceptAll: () => save(true, true),
      rejectAll: () => save(false, false),
    }),
    [choice, hydrated, settingsOpen, save],
  )

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
    </CookieConsentContext.Provider>
  )
}

export function useCookieConsent(): Ctx {
  const ctx = useContext(CookieConsentContext)
  if (!ctx) {
    throw new Error(
      'useCookieConsent must be used inside <CookieConsentProvider>',
    )
  }
  return ctx
}
