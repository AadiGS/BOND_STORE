/**
 * /api/favicon — resolves the current site favicon at request time.
 *
 * Fetches the Brand global and 302-redirects to the uploaded favicon (or
 * logoLight as fallback). Lets the Payload admin and any other consumer
 * point at a stable URL without rebuilding when the editor uploads a new
 * logo. Public-site favicon goes through `generateMetadata` in the root
 * layout instead — this route exists for the admin and external consumers.
 */
import { NextResponse } from 'next/server'

import { getPayloadClient } from '@/lib/payload'

type MediaLike = { url?: string | null } | string | null | undefined

const mediaUrl = (m: MediaLike): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

const FALLBACK_TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
)

export async function GET(): Promise<Response> {
  try {
    const payload = await getPayloadClient()
    const brand = (await payload.findGlobal({ slug: 'brand' })) as {
      favicon?: MediaLike
      logoLight?: MediaLike
    }
    const url = mediaUrl(brand.favicon) ?? mediaUrl(brand.logoLight)
    if (url) {
      // Cache briefly so admin doesn't refetch on every page load, but
      // short enough that uploads propagate quickly.
      const target = url.startsWith('http')
        ? url
        : new URL(
            url,
            process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
          ).toString()
      return NextResponse.redirect(target, {
        status: 302,
        headers: { 'Cache-Control': 'public, max-age=60' },
      })
    }
  } catch {
    // fall through to transparent placeholder
  }

  // No favicon configured — return a 1×1 transparent PNG so the browser
  // doesn't show a 404 in the network tab.
  return new Response(FALLBACK_TRANSPARENT_PNG, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=60',
    },
  })
}
