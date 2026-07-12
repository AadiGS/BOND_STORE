import type { MetadataRoute } from 'next'

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
).replace(/\/$/, '')

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        // /api/favicon and /api/media are explicitly re-allowed below: search
        // engines require the favicon/OG-image URLs to be crawlable (Google's
        // site-icon guidelines specifically call this out), and a blanket
        // Disallow: /api would otherwise block them along with everything
        // else under /api.
        allow: ['/', '/api/favicon', '/api/media'],
        disallow: ['/admin', '/api', '/sandbox/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
