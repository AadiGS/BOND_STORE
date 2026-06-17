import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'

type Cta = {
  enabled?: boolean | null
  label?: string | null
  link?: string | null
  style?: 'solid' | 'outline' | null
}

type Media = { url?: string | null }

export type CTABannerBlockProps = {
  headline?: string | null
  subheadline?: string | null
  backgroundImage?: Media | string | null
  backgroundColor?: string | null
  textColor?: 'light' | 'dark' | null
  ctaPrimary?: Cta | null
  ctaSecondary?: Cta | null
  alignment?: 'left' | 'center' | 'right' | null
}

const url = (m: CTABannerBlockProps['backgroundImage']): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

export function CTABannerBlock(props: CTABannerBlockProps) {
  const bg = url(props.backgroundImage)
  const isLight = (props.textColor ?? 'light') === 'light'
  const align =
    props.alignment === 'right'
      ? 'text-right items-end'
      : props.alignment === 'left'
        ? 'text-left items-start'
        : 'text-center items-center'

  return (
    <Section
      pad="lg"
      className="relative"
      style={{
        background:
          props.backgroundColor || (bg ? undefined : 'var(--theme-primary)'),
        color: isLight ? '#FFFFFF' : 'var(--theme-text)',
      }}
    >
      {bg ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bg}
            alt=""
            aria-hidden
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 -z-10 bg-black/40"
            aria-hidden
          />
        </>
      ) : null}
      <Container>
        <div className={`flex flex-col gap-4 ${align}`}>
          {props.headline ? (
            <h2 className="max-w-3xl text-3xl font-semibold sm:text-4xl">
              {props.headline}
            </h2>
          ) : null}
          {props.subheadline ? (
            <p className="max-w-2xl opacity-90">{props.subheadline}</p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-3">
            {props.ctaPrimary?.enabled !== false && props.ctaPrimary?.label ? (
              <Button
                variant={
                  props.ctaPrimary.style === 'outline'
                    ? 'outline'
                    : isLight
                      ? 'inverted'
                      : 'solid'
                }
                href={props.ctaPrimary.link || '/enquire'}
              >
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
        </div>
      </Container>
    </Section>
  )
}
