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
  const name = brandName || 'Satyakii Finadvisors'
  return (
    <Link
      href="/"
      className={`inline-flex min-w-0 max-w-[65%] items-center gap-2 sm:max-w-none ${className ?? ''}`}
      aria-label={name}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt || name}
          className="h-7 w-auto flex-none sm:h-8"
        />
      ) : null}
      <span className="truncate font-[var(--theme-font-heading)] text-base font-semibold text-primary sm:text-lg">
        {name}
      </span>
    </Link>
  )
}
