import { withPayload } from '@payloadcms/next/withPayload'

/**
 * Content-Security-Policy.
 *
 * Sources currently allowed:
 *   - self: own origin (HTML, JS, CSS, fonts, images, XHR)
 *   - 'unsafe-inline' + 'unsafe-eval' on scripts: Next.js dev / Payload admin
 *     require these. Tighten with nonces post-launch when we have a stable
 *     production budget for that refactor.
 *   - https://challenges.cloudflare.com: Turnstile widget on lead form
 *   - https://www.googletagmanager.com: GA4 script (loaded client-side by
 *     GA4Loader.tsx, only after analytics cookie consent)
 *   - https://www.google-analytics.com, https://*.google-analytics.com,
 *     https://*.analytics.google.com: GA4 hit/collect beacon endpoints, called
 *     by the googletagmanager.com script once loaded
 *   - data: + blob: for images/media (next/image + Payload uploads)
 *   - https: for media URLs Payload may serve from S3/Cloudfront once configured
 *
 * When adding ANY new third-party script (analytics, chat widget, payment SDK,
 * etc.), extend the relevant directive here AND log a comment with the reason.
 */
// Only emit `upgrade-insecure-requests` when the production origin is actually
// HTTPS. Otherwise running `pnpm start` locally (plain HTTP on the LAN) breaks
// CSS/JS loading because the browser tries to upgrade those subresource
// requests to HTTPS against a server that only serves HTTP — symptom is
// "site loads fine on localhost but no styles on a network IP".
const productionIsHttps =
  process.env.NODE_ENV === 'production' &&
  (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://')

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com",
  "frame-src 'self' https://challenges.cloudflare.com https://www.google.com",
  "media-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  productionIsHttps ? 'upgrade-insecure-requests' : '',
]
  .filter(Boolean)
  .join('; ')

const baseSecurityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: [
      'camera=()',
      'microphone=()',
      'geolocation=()',
      'payment=()',
      'usb=()',
      'magnetometer=()',
      'accelerometer=()',
      'gyroscope=()',
    ].join(', '),
  },
]

if (productionIsHttps) {
  baseSecurityHeaders.push({
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  })
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: [
    'pino',
    'pino-pretty',
    'thread-stream',
    'nodemailer',
    '@react-email/render',
    '@react-email/components',
  ],

  async headers() {
    return [
      {
        // Admin routes: live preview iframes itself, so SAMEORIGIN not DENY.
        source: '/admin/:path*',
        headers: [
          ...baseSecurityHeaders,
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          ...baseSecurityHeaders,
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ]
  },

  async redirects() {
    // HTTPS-only enforcement in production. Detect via x-forwarded-proto so
    // it works behind Vercel / Cloudflare / ALB / nginx terminators.
    if (process.env.NODE_ENV !== 'production') return []
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
    if (!siteUrl) return []
    let host
    try {
      host = new URL(siteUrl).host
    } catch {
      return []
    }
    return [
      {
        source: '/:path*',
        has: [
          { type: 'header', key: 'x-forwarded-proto', value: 'http' },
          { type: 'host', value: host },
        ],
        destination: `https://${host}/:path*`,
        permanent: true,
      },
    ]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
