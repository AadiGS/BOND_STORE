'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type EnquiryProductContext = {
  type: 'bond' | 'mf' | 'other' | 'general'
  slug?: string
  displayName?: string
}

type Ctx = {
  open: boolean
  product: EnquiryProductContext
  openModal: (p?: EnquiryProductContext) => void
  closeModal: () => void
}

const EnquiryModalContext = createContext<Ctx | null>(null)

export function EnquiryModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [product, setProduct] = useState<EnquiryProductContext>({
    type: 'general',
  })

  const openModal = useCallback((p?: EnquiryProductContext) => {
    if (p) setProduct(p)
    setOpen(true)
  }, [])

  const closeModal = useCallback(() => setOpen(false), [])

  const value = useMemo<Ctx>(
    () => ({ open, product, openModal, closeModal }),
    [open, product, openModal, closeModal],
  )

  return (
    <EnquiryModalContext.Provider value={value}>
      {children}
    </EnquiryModalContext.Provider>
  )
}

export function useEnquiryModal(): Ctx | null {
  return useContext(EnquiryModalContext)
}
