import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'

export type TextBlockProps = {
  content?: unknown
  width?: 'narrow' | 'medium' | 'wide' | null
  alignment?: 'left' | 'center' | null
}

export function TextBlockComponent(props: TextBlockProps) {
  return (
    <Section pad="md">
      <Container size={(props.width as 'narrow' | 'medium' | 'wide') ?? 'medium'}>
        <div
          className={
            props.alignment === 'center' ? 'text-center' : 'text-left'
          }
        >
          <RichTextRenderer content={props.content} />
        </div>
      </Container>
    </Section>
  )
}
