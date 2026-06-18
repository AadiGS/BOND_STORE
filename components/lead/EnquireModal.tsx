'use client'

import { X } from 'lucide-react'
import { useEffect } from 'react'

import {
  EnquiryForm,
  type ConsentLabels,
} from './EnquiryForm'
import { useEnquiryModal } from './enquiry-modal-context'

type Props = {
  consentLabels: ConsentLabels
}

export function EnquireModal({ consentLabels }: Props) {
  const ctx = useEnquiryModal()
  const open = ctx?.open ?? false

  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prev
      }
    }
  }, [open])

  if (!ctx || !open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquire-modal-title"
      className="fixed inset-0 z-[110] flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center"
    >
      <div className="w-full max-w-2xl rounded-[var(--radius)] border border-border bg-background shadow-xl">
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 id="enquire-modal-title" className="text-lg font-semibold">
            Enquire Now
          </h2>
          <button
            type="button"
            onClick={ctx.closeModal}
            aria-label="Close enquiry modal"
            className="text-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">
          <EnquiryForm
            defaultProductType={ctx.product.type}
            defaultProductSlug={ctx.product.slug}
            defaultProductDisplayName={ctx.product.displayName}
            isInModal
            consentLabels={consentLabels}
            onContinue={ctx.closeModal}
          />
        </div>
      </div>
    </div>
  )
}
