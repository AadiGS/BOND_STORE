/**
 * Custom admin login-screen logo — overrides Payload's default wordmark.
 *
 * Rendered by Payload at `admin.components.graphics.Logo` (the large graphic
 * above the email/password fields on the login + create-first-user screens).
 * Reads the Brand global so it stays in sync whenever the editor uploads a
 * new logo — no rebuild needed. Falls back to the site name as text if no
 * logo is configured, so the panel never reverts to Payload branding.
 */
import { getPayloadClient } from '@/lib/payload'

type MediaLike = { url?: string | null; alt?: string | null } | string | null | undefined

const mediaUrl = (m: MediaLike): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

export default async function BrandLogo() {
  let logoSrc: string | undefined
  let siteName = 'Satyakii Finadvisors'
  try {
    const payload = await getPayloadClient()
    const brand = (await payload.findGlobal({ slug: 'brand' })) as {
      siteName?: string
      logoLight?: MediaLike
      logoDark?: MediaLike
    }
    logoSrc = mediaUrl(brand.logoLight) ?? mediaUrl(brand.logoDark)
    if (brand.siteName) siteName = brand.siteName
  } catch {
    // fall through to text
  }

  if (logoSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoSrc}
        alt={siteName}
        style={{ maxHeight: 60, maxWidth: 240, width: 'auto', height: 'auto' }}
      />
    )
  }

  return (
    <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--theme-text)' }}>
      {siteName}
    </span>
  )
}
