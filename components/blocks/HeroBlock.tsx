import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'

type Cta = {
  enabled?: boolean | null
  label?: string | null
  link?: string | null
}

type Media = { url?: string | null; alt?: string | null }

type Stat = {
  label?: string | null
  value?: string | null
  suffix?: string | null
}

export type HeroBlockProps = {
  headline?: string | null
  subheadline?: string | null
  backgroundImage?: Media | string | null
  backgroundOverlay?: string | null
  alignment?: 'left' | 'center' | null
  ctaPrimary?: Cta | null
  ctaSecondary?: Cta | null
  showStats?: boolean | null
  stats?: Stat[] | null
}

const resolveUrl = (m: HeroBlockProps['backgroundImage']): string | undefined => {
  if (!m) return undefined
  if (typeof m === 'string') return undefined
  return m.url ?? undefined
}

const OVERLAY_STYLE: Record<string, string> = {
  none: '',
  dark: 'bg-black/40',
  light: 'bg-white/30',
  gradient_dark: 'bg-gradient-to-t from-black/70 via-black/30 to-transparent',
  gradient_light: 'bg-gradient-to-t from-white/70 via-white/30 to-transparent',
}

// Default background when no image is supplied — a soft brand-tinted gradient
// + decorative blur so the hero has visual weight without requiring a photo.
const FALLBACK_BG =
  'bg-gradient-to-br from-primary/[0.08] via-background to-primary/[0.04]'

export function HeroBlock(props: HeroBlockProps) {
  const bgUrl = resolveUrl(props.backgroundImage)
  const overlay = OVERLAY_STYLE[props.backgroundOverlay ?? 'none'] ?? ''
  const align = props.alignment === 'center' ? 'text-center mx-auto' : 'text-left'

  return (
    <Section
      pad="md"
      className={`relative overflow-hidden ${bgUrl ? '' : FALLBACK_BG}`}
    >
      {bgUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bgUrl}
          alt=""
          aria-hidden
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
      ) : (
        // Decorative blurred dots in brand color — no image, no payload, just CSS.
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-32 -left-20 -z-10 h-72 w-72 rounded-full bg-primary/[0.07] blur-3xl"
          />
        </>
      )}
      {bgUrl && overlay ? (
        <div className={`absolute inset-0 -z-10 ${overlay}`} aria-hidden />
      ) : null}

      <Container>
        <div className={`max-w-3xl ${align}`}>
          {props.headline ? (
            <h1 className="text-4xl sm:text-5xl font-semibold leading-tight">
              {props.headline}
            </h1>
          ) : null}
          {props.subheadline ? (
            <p className="mt-4 text-lg text-muted">{props.subheadline}</p>
          ) : null}

          <div
            className={`mt-6 flex flex-wrap gap-3 ${
              props.alignment === 'center' ? 'justify-center' : ''
            }`}
          >
            {props.ctaPrimary?.enabled !== false && props.ctaPrimary?.label ? (
              <Button href={props.ctaPrimary.link || '/enquire'}>
                {props.ctaPrimary.label}
              </Button>
            ) : null}
            {props.ctaSecondary?.enabled && props.ctaSecondary?.label ? (
              <Button
                variant="outline"
                href={props.ctaSecondary.link || '/enquire'}
              >
                {props.ctaSecondary.label}
              </Button>
            ) : null}
          </div>

          {props.showStats && props.stats && props.stats.length > 0 ? (
            <dl
              className={`mt-10 grid grid-cols-${Math.min(
                props.stats.length,
                3,
              )} gap-6`}
            >
              {props.stats.slice(0, 3).map((s, i) => (
                <div key={i}>
                  <dt className="text-3xl font-semibold text-primary">
                    {s.value}
                    {s.suffix ? (
                      <span className="text-2xl">{s.suffix}</span>
                    ) : null}
                  </dt>
                  {s.label ? (
                    <dd className="mt-1 text-xs uppercase tracking-wide text-muted">
                      {s.label}
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </Container>
    </Section>
  )
}
