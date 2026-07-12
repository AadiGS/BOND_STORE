import type { Metadata } from 'next'
import { Fraunces, Inter } from 'next/font/google'

import { GA4Loader } from '@/components/analytics/GA4Loader'
import { GA4PageviewTracker } from '@/components/analytics/GA4PageviewTracker'
import { CookieBanner } from '@/components/cookie/CookieBanner'
import { CookieConsentProvider } from '@/components/cookie/cookie-consent-context'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { EnquireModal } from '@/components/lead/EnquireModal'
import { EnquiryModalProvider } from '@/components/lead/enquiry-modal-context'
import { CompareBar } from '@/components/product/CompareBar'
import { CompareProvider } from '@/components/product/compare-context'
import { JsonLd } from '@/components/seo/JsonLd'
import { getBrand, getCompliance } from '@/lib/bonds-query'
import { getPayloadClient } from '@/lib/payload'
import { organizationJsonLd } from '@/lib/structured-data'
import { getThemeTokens, themeToCssVars } from '@/lib/theme'

import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
})

type LegalBlocks = {
  cookieBanner?: {
    bannerText?: string
    acceptAllLabel?: string
    rejectAllLabel?: string
    customizeLabel?: string
    saveLabel?: string
  }
  enquiryFormConsent?: {
    contactConsent?: string
    marketingConsent?: string
    whatsappConsent?: string
    ageConfirmation?: string
  }
}

const COOKIE_FALLBACKS = {
  bannerText:
    'We use cookies to enhance your experience, analyze traffic, and personalize content. You can choose which categories to allow.',
  acceptAllLabel: 'Accept All',
  rejectAllLabel: 'Reject All',
  customizeLabel: 'Customize',
  saveLabel: 'Save Preferences',
}

const CONSENT_FALLBACKS = {
  contactConsent:
    'I consent to Satyakii Finadvisors LLP storing and using my contact details to respond to my enquiry. I understand I can withdraw this consent at any time.',
  marketingConsent:
    "I'd like to receive updates about new bonds and offers (optional).",
  whatsappConsent: 'Send me updates on WhatsApp (optional).',
  ageConfirmation: 'I confirm I am 18 years of age or older.',
}

async function getLegalLabels() {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({
      slug: 'legal-blocks',
    })) as LegalBlocks
    const c = lb.cookieBanner ?? {}
    const e = lb.enquiryFormConsent ?? {}
    return {
      cookie: {
        bannerText: c.bannerText ?? COOKIE_FALLBACKS.bannerText,
        acceptAllLabel: c.acceptAllLabel ?? COOKIE_FALLBACKS.acceptAllLabel,
        rejectAllLabel: c.rejectAllLabel ?? COOKIE_FALLBACKS.rejectAllLabel,
        customizeLabel: c.customizeLabel ?? COOKIE_FALLBACKS.customizeLabel,
        saveLabel: c.saveLabel ?? COOKIE_FALLBACKS.saveLabel,
      },
      consent: {
        contactConsent: e.contactConsent ?? CONSENT_FALLBACKS.contactConsent,
        marketingConsent:
          e.marketingConsent ?? CONSENT_FALLBACKS.marketingConsent,
        whatsappConsent: e.whatsappConsent ?? CONSENT_FALLBACKS.whatsappConsent,
        ageConfirmation:
          e.ageConfirmation ?? CONSENT_FALLBACKS.ageConfirmation,
      },
    }
  } catch {
    return { cookie: COOKIE_FALLBACKS, consent: CONSENT_FALLBACKS }
  }
}

type MediaLike = { url?: string | null; alt?: string | null } | string | null | undefined

const mediaUrl = (m: MediaLike): string | undefined => {
  if (!m || typeof m === 'string' || typeof m === 'number') return undefined
  return m.url ?? undefined
}

export async function generateMetadata(): Promise<Metadata> {
  try {
    const payload = await getPayloadClient()
    const [seo, brand] = await Promise.all([
      payload.findGlobal({ slug: 'seo-defaults' }) as Promise<{
        defaultTitle?: string
        titleTemplate?: string
        defaultDescription?: string
      }>,
      payload.findGlobal({ slug: 'brand' }) as Promise<{
        favicon?: MediaLike
        logoLight?: MediaLike
      }>,
    ])
    // Prefer the dedicated favicon upload; fall back to the light logo if the
    // editor only uploaded that.
    const iconUrl = mediaUrl(brand.favicon) ?? mediaUrl(brand.logoLight)
    return {
      title: {
        default:
          seo.defaultTitle ?? 'Satyakii Finadvisors LLP',
        template: seo.titleTemplate?.replace('%s', '%s') ?? '%s | Satyakii Finadvisors',
      },
      description:
        seo.defaultDescription ??
        'Information site for Satyakii Finadvisors LLP. Bonds, mutual funds, and other financial products.',
      icons: iconUrl
        ? {
            icon: iconUrl,
            shortcut: iconUrl,
            apple: iconUrl,
          }
        : undefined,
    }
  } catch {
    return {
      title: 'Satyakii Finadvisors',
      description: 'Information site.',
    }
  }
}

export default async function FrontendLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const theme = await getThemeTokens()
  const themeVars = themeToCssVars(theme)
  const labels = await getLegalLabels()
  const compliance = await getCompliance()
  const brand = await getBrand()

  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body
        style={themeVars as React.CSSProperties}
        className="min-h-screen bg-background text-foreground antialiased"
      >
        <JsonLd data={organizationJsonLd(compliance, brand)} />
        {/* Skip-to-content link — visually hidden until keyboard-focused. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius)] focus:bg-primary focus:px-4 focus:py-2 focus:text-white focus:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          Skip to main content
        </a>
        <CookieConsentProvider>
          <CompareProvider>
            <EnquiryModalProvider>
              <Header />
              <main id="main-content" className="min-h-[60vh]">{children}</main>
              <Footer />
              <CompareBar />
              <EnquireModal consentLabels={labels.consent} />
              <CookieBanner {...labels.cookie} />
              <GA4Loader />
              <GA4PageviewTracker />
            </EnquiryModalProvider>
          </CompareProvider>
        </CookieConsentProvider>
      </body>
    </html>
  )
}
