'use client'

import { useState } from 'react'

import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

type Media = { url?: string | null; alt?: string | null }
type Image = {
  image?: Media | string | null
  caption?: string | null
  alt?: string | null
}

export type ImageGalleryBlockProps = {
  headline?: string | null
  images?: Image[] | null
  layout?: 'grid_2' | 'grid_3' | 'grid_4' | 'masonry' | null
}

const COLS: Record<string, string> = {
  grid_2: 'sm:grid-cols-2',
  grid_3: 'sm:grid-cols-3',
  grid_4: 'sm:grid-cols-2 md:grid-cols-4',
  masonry: 'sm:grid-cols-3',
}

const url = (m: Image['image']): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

export function ImageGalleryBlock(props: ImageGalleryBlockProps) {
  const images = (props.images ?? [])
    .map((img) => ({ ...img, _url: url(img.image) }))
    .filter((img): img is typeof img & { _url: string } => Boolean(img._url))
  const [activeIndex, setActive] = useState<number | null>(null)

  if (images.length === 0) return null

  return (
    <Section>
      <Container>
        {props.headline ? (
          <h2 className="text-2xl font-semibold sm:text-3xl">
            {props.headline}
          </h2>
        ) : null}
        <div
          className={`mt-6 grid grid-cols-1 gap-3 ${
            COLS[props.layout ?? 'grid_3']
          }`}
        >
          {images.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              className="group overflow-hidden rounded-[var(--radius)] border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img._url}
                alt={img.alt ?? ''}
                className="aspect-[4/3] w-full object-cover transition group-hover:scale-105"
              />
            </button>
          ))}
        </div>

        {activeIndex !== null ? (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setActive(null)}
          >
            <div className="max-h-[90vh] max-w-[90vw]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[activeIndex]!._url}
                alt={images[activeIndex]!.alt ?? ''}
                className="max-h-[85vh] max-w-[90vw] object-contain"
              />
              {images[activeIndex]!.caption ? (
                <p className="mt-3 text-center text-sm text-white/90">
                  {images[activeIndex]!.caption}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </Container>
    </Section>
  )
}
