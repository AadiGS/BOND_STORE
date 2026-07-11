/**
 * Custom admin nav icon — overrides Payload's default icon in the sidebar.
 *
 * Rendered by Payload at `admin.components.graphics.Icon` (the small square
 * mark at the top of the left nav). Reads the Brand global (favicon first,
 * then logoLight) so it stays in sync with editor uploads. Falls back to the
 * site name's first letter so the panel never reverts to Payload branding.
 */
import { getPayloadClient } from '@/lib/payload'

type MediaLike = { url?: string | null; alt?: string | null } | string | null | undefined

const mediaUrl = (m: MediaLike): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

export default async function BrandIcon() {
  let iconSrc: string | undefined
  let siteName = 'Satyakii Finadvisors'
  try {
    const payload = await getPayloadClient()
    const brand = (await payload.findGlobal({ slug: 'brand' })) as {
      siteName?: string
      favicon?: MediaLike
      logoLight?: MediaLike
    }
    iconSrc = mediaUrl(brand.favicon) ?? mediaUrl(brand.logoLight)
    if (brand.siteName) siteName = brand.siteName
  } catch {
    // fall through to letter mark
  }

  if (iconSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={iconSrc}
        alt={siteName}
        style={{ height: 26, width: 26, objectFit: 'contain' }}
      />
    )
  }

  return (
    <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--theme-text)' }}>
      {siteName.charAt(0)}
    </span>
  )
}
