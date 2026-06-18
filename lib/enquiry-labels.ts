import { cache } from 'react'

import { getPayloadClient } from './payload'

const FALLBACKS = {
  contactConsent:
    'I consent to Satyakii Finadvisors LLP storing and using my contact details to respond to my enquiry. I understand I can withdraw this consent at any time.',
  marketingConsent:
    "I'd like to receive updates about new bonds and offers (optional).",
  whatsappConsent: 'Send me updates on WhatsApp (optional).',
  ageConfirmation: 'I confirm I am 18 years of age or older.',
}

export const getConsentLabels = cache(async () => {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({ slug: 'legal-blocks' })) as {
      enquiryFormConsent?: {
        contactConsent?: string
        marketingConsent?: string
        whatsappConsent?: string
        ageConfirmation?: string
      }
    }
    const e = lb.enquiryFormConsent ?? {}
    return {
      contactConsent: e.contactConsent ?? FALLBACKS.contactConsent,
      marketingConsent: e.marketingConsent ?? FALLBACKS.marketingConsent,
      whatsappConsent: e.whatsappConsent ?? FALLBACKS.whatsappConsent,
      ageConfirmation: e.ageConfirmation ?? FALLBACKS.ageConfirmation,
    }
  } catch {
    return FALLBACKS
  }
})

export type ResolvedProduct = {
  type: 'bond' | 'mf' | 'other' | 'general'
  slug?: string
  displayName?: string
}

export async function resolveEnquiryProduct(
  type: string | undefined,
  slug: string | undefined,
): Promise<ResolvedProduct> {
  if (!slug || !type || type === 'general') {
    return { type: 'general' }
  }
  try {
    const payload = await getPayloadClient()
    if (type === 'bond') {
      const r = await payload.find({
        collection: 'bonds',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 0,
      })
      const b = r.docs[0] as unknown as Record<string, unknown> | undefined
      return {
        type: 'bond',
        slug,
        displayName: (b?.displayName as string) ?? undefined,
      }
    }
    if (type === 'mf') {
      const r = await payload.find({
        collection: 'mutual-funds',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 0,
      })
      const m = r.docs[0] as unknown as Record<string, unknown> | undefined
      return {
        type: 'mf',
        slug,
        displayName: (m?.schemeName as string) ?? undefined,
      }
    }
    if (type === 'other') {
      const r = await payload.find({
        collection: 'other-products',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 0,
      })
      const o = r.docs[0] as unknown as Record<string, unknown> | undefined
      return {
        type: 'other',
        slug,
        displayName: (o?.title as string) ?? undefined,
      }
    }
  } catch {
    // fall through
  }
  return { type: 'general' }
}
