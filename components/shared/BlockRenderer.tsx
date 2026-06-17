import { CalculatorEmbedBlock } from '@/components/blocks/CalculatorEmbedBlock'
import { ComparisonTableBlock } from '@/components/blocks/ComparisonTableBlock'
import { CTABannerBlock } from '@/components/blocks/CTABannerBlock'
import { FAQAccordionBlock } from '@/components/blocks/FAQAccordionBlock'
import { FeaturedByIDBlock } from '@/components/blocks/FeaturedByIDBlock'
import { FeaturedByTagBlock } from '@/components/blocks/FeaturedByTagBlock'
import { HeroBlock } from '@/components/blocks/HeroBlock'
import { HeroCarouselBlock } from '@/components/blocks/HeroCarouselBlock'
import { ImageGalleryBlock } from '@/components/blocks/ImageGalleryBlock'
import { LogoStripBlock } from '@/components/blocks/LogoStripBlock'
import { StatsCountersBlock } from '@/components/blocks/StatsCountersBlock'
import { TestimonialsBlock } from '@/components/blocks/TestimonialsBlock'
import { TextBlockComponent } from '@/components/blocks/TextBlock'
import { TwoColumnBlock } from '@/components/blocks/TwoColumnBlock'

type BlockEntry = Record<string, unknown> & { blockType?: string }

function UnknownBlock({ blockType }: { blockType?: string }) {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `[BlockRenderer] Unknown blockType "${blockType}" — skipping render.`,
    )
  }
  return null
}

const renderOne = (block: BlockEntry, i: number) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b = block as any
  switch (block.blockType) {
    case 'hero':
      return <HeroBlock key={i} {...b} />
    case 'hero-carousel':
      return <HeroCarouselBlock key={i} {...b} />
    case 'featured-by-tag':
      return <FeaturedByTagBlock key={i} {...b} />
    case 'featured-by-id':
      return <FeaturedByIDBlock key={i} {...b} />
    case 'text-block':
      return <TextBlockComponent key={i} {...b} />
    case 'two-column':
      return <TwoColumnBlock key={i} {...b} />
    case 'faq-accordion':
      // FAQAccordionBlock is async (fetches FAQs by id); rendering directly is
      // valid in Server Components.
      return <FAQAccordionBlock key={i} {...b} />
    case 'cta-banner':
      return <CTABannerBlock key={i} {...b} />
    case 'stats-counters':
      return <StatsCountersBlock key={i} {...b} />
    case 'logo-strip':
      return <LogoStripBlock key={i} {...b} />
    case 'comparison-table':
      return <ComparisonTableBlock key={i} {...b} />
    case 'calculator-embed':
      return <CalculatorEmbedBlock key={i} {...b} />
    case 'testimonials':
      return <TestimonialsBlock key={i} {...b} />
    case 'image-gallery':
      return <ImageGalleryBlock key={i} {...b} />
    default:
      return <UnknownBlock key={i} blockType={block.blockType} />
  }
}

type Props = {
  layout?: BlockEntry[] | null
}

export function BlockRenderer({ layout }: Props) {
  if (!Array.isArray(layout) || layout.length === 0) return null
  return <>{layout.map((block, i) => renderOne(block, i))}</>
}
