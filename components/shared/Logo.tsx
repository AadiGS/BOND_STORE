import Link from 'next/link'

type MediaLike = { url?: string | null; alt?: string | null } | string | null | undefined

type Props = {
  brandName?: string | null
  logo?: MediaLike
  className?: string
}

const resolveMedia = (m: MediaLike): { url?: string; alt?: string } => {
  if (!m) return {}
  if (typeof m === 'string') return {}
  return { url: m.url ?? undefined, alt: m.alt ?? undefined }
}

export function Logo({ brandName, logo, className }: Props) {
  const { url, alt } = resolveMedia(logo)
  return (
    <Link href="/" className={`inline-flex items-center gap-2 ${className ?? ''}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt || brandName || 'Logo'}
          className="h-8 w-auto"
        />
      ) : (
        <span className="font-[var(--theme-font-heading)] text-lg font-semibold text-primary">
          {brandName || 'Satyakii Finadvisors'}
        </span>
      )}
    </Link>
  )
}
