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

const STORAGE_KEY = 'compare-bonds-v1'
export const COMPARE_MAX = 3

type Ctx = {
  /** ISINs currently selected for comparison (max 3). */
  isins: string[]
  hydrated: boolean
  has: (isin: string) => boolean
  add: (isin: string) => void
  remove: (isin: string) => void
  clear: () => void
}

const CompareContext = createContext<Ctx | null>(null)

export function CompareProvider({ children }: { children: ReactNode }) {
  const [isins, setIsins] = useState<string[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as string[]
        if (Array.isArray(parsed)) {
          setIsins(parsed.slice(0, COMPARE_MAX))
        }
      }
    } catch {
      // ignore
    }
    setHydrated(true)
  }, [])

  const persist = useCallback((next: string[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
    setIsins(next)
  }, [])

  const add = useCallback(
    (isin: string) => {
      setIsins((prev) => {
        if (prev.includes(isin) || prev.length >= COMPARE_MAX) return prev
        const next = [...prev, isin]
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })
    },
    [],
  )

  const remove = useCallback(
    (isin: string) => {
      setIsins((prev) => {
        const next = prev.filter((i) => i !== isin)
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })
    },
    [],
  )

  const clear = useCallback(() => persist([]), [persist])

  const value = useMemo<Ctx>(
    () => ({
      isins,
      hydrated,
      has: (isin: string) => isins.includes(isin),
      add,
      remove,
      clear,
    }),
    [isins, hydrated, add, remove, clear],
  )

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  )
}

export function useCompare(): Ctx {
  const ctx = useContext(CompareContext)
  if (!ctx) {
    throw new Error('useCompare must be used inside <CompareProvider>')
  }
  return ctx
}
