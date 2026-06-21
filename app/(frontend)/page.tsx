import type { Metadata } from 'next'

import { HeroBlock } from '@/components/blocks/HeroBlock'
import { LivePageRenderer } from '@/components/preview/LivePageRenderer'
import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { getPageBySlug } from '@/lib/pages'

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug('home')
  if (!page) return {}
  return {
    title: page.metaTitle,
    description: page.metaDescription,
  }
}

export default async function HomePage({ searchParams }: Props) {
  const sp = await searchParams
  const isPreview =
    sp['live-preview'] === 'true' || sp.livePreview === 'true'

  const page = await getPageBySlug('home')

  if (page?.layout && page.layout.length > 0) {
    if (isPreview) {
      return (
        <LivePageRenderer
          initialPage={page}
          serverURL={process.env.NEXT_PUBLIC_SITE_URL ?? ''}
        />
      )
    }
    return <BlockRenderer layout={page.layout} />
  }

  return (
    <HeroBlock
      headline="Welcome to Satyakii Finadvisors"
      subheadline="Independent advisory for bonds, mutual funds, and fixed-income solutions. Site content is being prepared — please come back soon."
      alignment="center"
      ctaPrimary={{ enabled: true, label: 'Enquire Now', link: '/enquire' }}
    />
  )
}
