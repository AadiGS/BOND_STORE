import type { Metadata } from 'next'
import { Fraunces, Inter } from 'next/font/google'

import { GA4Loader } from '@/components/analytics/GA4Loader'
import { CookieBanner } from '@/components/cookie/CookieBanner'
import { CookieConsentProvider } from '@/components/cookie/cookie-consent-context'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { CompareBar } from '@/components/product/CompareBar'
import { CompareProvider } from '@/components/product/compare-context'
import { getPayloadClient } from '@/lib/payload'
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
}

const COOKIE_FALLBACKS = {
  bannerText:
    'We use cookies to enhance your experience, analyze traffic, and personalize content. You can choose which categories to allow.',
  acceptAllLabel: 'Accept All',
  rejectAllLabel: 'Reject All',
  customizeLabel: 'Customize',
  saveLabel: 'Save Preferences',
}

async function getCookieLabels() {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({
      slug: 'legal-blocks',
    })) as LegalBlocks
    const c = lb.cookieBanner ?? {}
    return {
      bannerText: c.bannerText ?? COOKIE_FALLBACKS.bannerText,
      acceptAllLabel: c.acceptAllLabel ?? COOKIE_FALLBACKS.acceptAllLabel,
      rejectAllLabel: c.rejectAllLabel ?? COOKIE_FALLBACKS.rejectAllLabel,
      customizeLabel: c.customizeLabel ?? COOKIE_FALLBACKS.customizeLabel,
      saveLabel: c.saveLabel ?? COOKIE_FALLBACKS.saveLabel,
    }
  } catch {
    return COOKIE_FALLBACKS
  }
}

export async function generateMetadata(): Promise<Metadata> {
  try {
    const payload = await getPayloadClient()
    const seo = (await payload.findGlobal({
      slug: 'seo-defaults',
    })) as {
      defaultTitle?: string
      titleTemplate?: string
      defaultDescription?: string
    }
    return {
      title: {
        default:
          seo.defaultTitle ?? 'Satyakii Finadvisors LLP',
        template: seo.titleTemplate?.replace('%s', '%s') ?? '%s | Satyakii Finadvisors',
      },
      description:
        seo.defaultDescription ??
        'Information site for Satyakii Finadvisors LLP. Bonds, mutual funds, and other financial products.',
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
  const cookieLabels = await getCookieLabels()

  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body
        style={themeVars as React.CSSProperties}
        className="min-h-screen bg-background text-foreground antialiased"
      >
        <CookieConsentProvider>
          <CompareProvider>
            <Header />
            <main className="min-h-[60vh]">{children}</main>
            <Footer />
            <CompareBar />
            <CookieBanner {...cookieLabels} />
            <GA4Loader />
          </CompareProvider>
        </CookieConsentProvider>
      </body>
    </html>
  )
}
