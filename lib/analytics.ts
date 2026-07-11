/**
 * Thin wrapper around `window.gtag`. Safe to call from anywhere — no-ops on
 * the server, before GA4 has loaded, or when the visitor hasn't granted
 * analytics consent (GA4Loader only defines `window.gtag` once consent is
 * given, so an undefined `gtag` IS the consent check).
 *
 * Never pass PII (name, email, phone) as an event param — GA4 is not a
 * consent surface for that data; it's for aggregate behavior analysis.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export type AnalyticsParams = Record<
  string,
  string | number | boolean | null | undefined
>

export const trackEvent = (name: string, params?: AnalyticsParams): void => {
  if (typeof window === 'undefined') return
  window.gtag?.('event', name, params)
}

/** SPA route-change pageview. The very first pageview is sent by GA4Loader's
 *  initial `gtag('config', ...)` call — callers should skip that one. */
export const trackPageview = (path: string, title?: string): void => {
  if (typeof window === 'undefined') return
  window.gtag?.('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: title ?? document.title,
  })
}
