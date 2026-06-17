import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'

type Media = { url?: string | null; alt?: string | null }
type Side = {
  type?: 'text' | 'image' | null
  text?: unknown
  image?: Media | string | null
  imageCaption?: string | null
}

export type TwoColumnBlockProps = {
  leftContent?: Side | null
  rightContent?: Side | null
  columnRatio?: string | null
  verticalAlignment?: 'top' | 'center' | 'bottom' | null
}

const RATIO: Record<string, string> = {
  '50_50': 'sm:grid-cols-2',
  '60_40': 'sm:grid-cols-[3fr_2fr]',
  '40_60': 'sm:grid-cols-[2fr_3fr]',
  '70_30': 'sm:grid-cols-[7fr_3fr]',
  '30_70': 'sm:grid-cols-[3fr_7fr]',
}

const ALIGN: Record<string, string> = {
  top: 'items-start',
  center: 'items-center',
  bottom: 'items-end',
}

const url = (m: Side['image']): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

const alt = (m: Side['image']): string => {
  if (!m || typeof m === 'string') return ''
  return m.alt ?? ''
}

function SideBlock({ side }: { side?: Side | null }) {
  if (!side) return null
  if (side.type === 'image') {
    const u = url(side.image)
    if (!u) return null
    return (
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={u}
          alt={alt(side.image)}
          className="w-full rounded-[var(--radius)] border border-border"
        />
        {side.imageCaption ? (
          <figcaption className="mt-2 text-xs text-muted">
            {side.imageCaption}
          </figcaption>
        ) : null}
      </figure>
    )
  }
  return <RichTextRenderer content={side.text} />
}

export function TwoColumnBlock(props: TwoColumnBlockProps) {
  const ratio = RATIO[props.columnRatio ?? '50_50'] ?? RATIO['50_50']!
  const align = ALIGN[props.verticalAlignment ?? 'top'] ?? ALIGN.top!
  return (
    <Section>
      <Container>
        <div className={`grid grid-cols-1 gap-8 ${ratio} ${align}`}>
          <SideBlock side={props.leftContent} />
          <SideBlock side={props.rightContent} />
        </div>
      </Container>
    </Section>
  )
}
