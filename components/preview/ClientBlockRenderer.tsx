'use client'

import { ComparisonTableBlock } from '@/components/blocks/ComparisonTableBlock'
import { CTABannerBlock } from '@/components/blocks/CTABannerBlock'
import { HeroBlock } from '@/components/blocks/HeroBlock'
import { HeroCarouselBlock } from '@/components/blocks/HeroCarouselBlock'
import { ImageGalleryBlock } from '@/components/blocks/ImageGalleryBlock'
import { LogoStripBlock } from '@/components/blocks/LogoStripBlock'
import { StatsCountersBlock } from '@/components/blocks/StatsCountersBlock'
import { TestimonialsBlock } from '@/components/blocks/TestimonialsBlock'
import { TextBlockComponent } from '@/components/blocks/TextBlock'
import { TwoColumnBlock } from '@/components/blocks/TwoColumnBlock'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

type Block = Record<string, unknown> & { blockType?: string }

const DATA_BACKED_BLOCKS = new Set([
  'featured-by-tag',
  'featured-by-id',
  'faq-accordion',
  // CalculatorEmbedBlock is async (loads disclaimer from a global); preview
  // can't render server-side fetches.
  'calculator-embed',
])

function PreviewPlaceholder({ blockType }: { blockType: string }) {
  const label =
    blockType === 'featured-by-tag'
      ? 'Featured by Tag'
      : blockType === 'featured-by-id'
        ? 'Featured by ID'
        : blockType === 'calculator-embed'
          ? 'Calculator'
          : 'FAQ Accordion'
  return (
    <Section pad="sm">
      <Container>
        <div className="rounded-[var(--radius)] border border-dashed border-border bg-foreground/[0.02] p-6 text-center text-sm text-muted">
          <strong>{label}</strong> — live preview not available for blocks that
          fetch records from the database. Save the page to see this block
          render.
        </div>
      </Container>
    </Section>
  )
}

const renderOne = (block: Block, i: number) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b = block as any
  switch (block.blockType) {
    case 'hero':
      return <HeroBlock key={i} {...b} />
    case 'hero-carousel':
      return <HeroCarouselBlock key={i} {...b} />
    case 'text-block':
      return <TextBlockComponent key={i} {...b} />
    case 'two-column':
      return <TwoColumnBlock key={i} {...b} />
    case 'cta-banner':
      return <CTABannerBlock key={i} {...b} />
    case 'stats-counters':
      return <StatsCountersBlock key={i} {...b} />
    case 'logo-strip':
      return <LogoStripBlock key={i} {...b} />
    case 'comparison-table':
      return <ComparisonTableBlock key={i} {...b} />
    case 'calculator-embed':
      // handled via DATA_BACKED_BLOCKS placeholder below; case kept for clarity
      return <PreviewPlaceholder key={i} blockType="calculator-embed" />
    case 'testimonials':
      return <TestimonialsBlock key={i} {...b} />
    case 'image-gallery':
      return <ImageGalleryBlock key={i} {...b} />
    default:
      if (block.blockType && DATA_BACKED_BLOCKS.has(block.blockType)) {
        return <PreviewPlaceholder key={i} blockType={block.blockType} />
      }
      return null
  }
}

type Props = { layout?: Block[] | null }

export function ClientBlockRenderer({ layout }: Props) {
  if (!Array.isArray(layout) || layout.length === 0) return null
  return <>{layout.map((b, i) => renderOne(b, i))}</>
}
