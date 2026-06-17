import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

type Media = { url?: string | null; alt?: string | null }
type LogoEntry = {
  logo?: Media | string | null
  alt?: string | null
  link?: string | null
}

export type LogoStripBlockProps = {
  headline?: string | null
  logos?: LogoEntry[] | null
  displayStyle?: 'static' | 'marquee' | null
  grayscale?: boolean | null
}

const url = (m: LogoEntry['logo']): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

export function LogoStripBlock(props: LogoStripBlockProps) {
  const logos = (props.logos ?? []).filter((l) => url(l.logo))
  if (logos.length === 0) return null

  return (
    <Section pad="sm">
      <Container>
        {props.headline ? (
          <p className="text-center text-xs uppercase tracking-wide text-muted">
            {props.headline}
          </p>
        ) : null}
        <div
          className={`mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 ${
            props.grayscale ? 'opacity-70' : ''
          }`}
        >
          {logos.map((l, i) => {
            const u = url(l.logo)!
            const content = (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={u}
                alt={l.alt ?? ''}
                className={`h-8 w-auto object-contain ${
                  props.grayscale
                    ? 'grayscale transition hover:grayscale-0'
                    : ''
                }`}
              />
            )
            if (l.link) {
              return (
                <a
                  key={i}
                  href={l.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {content}
                </a>
              )
            }
            return <div key={i}>{content}</div>
          })}
        </div>
      </Container>
    </Section>
  )
}
