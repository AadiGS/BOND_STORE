'use client'

import Script from 'next/script'
import { useEffect } from 'react'

import { useCookieConsent } from '@/components/cookie/cookie-consent-context'

export function GA4Loader() {
  const { choice, hydrated } = useCookieConsent()
  const measurementId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID

  useEffect(() => {
    if (!measurementId && process.env.NODE_ENV !== 'production') {
      console.info(
        '[GA4Loader] NEXT_PUBLIC_GA4_MEASUREMENT_ID not set; analytics disabled in dev.',
      )
    }
  }, [measurementId])

  if (!hydrated || !choice?.analytics || !measurementId) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){ dataLayer.push(arguments); }
          gtag('js', new Date());
          gtag('config', '${measurementId}', { anonymize_ip: true });
        `}
      </Script>
    </>
  )
}
