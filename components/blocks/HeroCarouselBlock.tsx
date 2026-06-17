'use client'

import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'

type Media = { url?: string | null; alt?: string | null }

type Slide = {
  headline?: string | null
  subheadline?: string | null
  backgroundImage?: Media | string | null
  ctaLabel?: string | null
  ctaLink?: string | null
  textColor?: 'light' | 'dark' | null
}

export type HeroCarouselBlockProps = {
  slides?: Slide[] | null
  autoplay?: boolean | null
  autoplayIntervalMs?: number | null
  showIndicators?: boolean | null
  showArrows?: boolean | null
}

const url = (m: Slide['backgroundImage']): string | undefined => {
  if (!m || typeof m === 'string') return undefined
  return m.url ?? undefined
}

export function HeroCarouselBlock(props: HeroCarouselBlockProps) {
  const slides = props.slides ?? []
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true })
  const [selected, setSelected] = useState(0)

  const onSelect = useCallback(() => {
    if (emblaApi) setSelected(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    emblaApi.on('select', onSelect)
    onSelect()
  }, [emblaApi, onSelect])

  useEffect(() => {
    if (!emblaApi || props.autoplay === false) return
    const interval = props.autoplayIntervalMs ?? 5000
    const id = window.setInterval(() => emblaApi.scrollNext(), interval)
    return () => window.clearInterval(id)
  }, [emblaApi, props.autoplay, props.autoplayIntervalMs])

  if (slides.length === 0) return null

  return (
    <Section pad="none" className="relative">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {slides.map((slide, i) => {
            const bg = url(slide.backgroundImage)
            const textLight = (slide.textColor ?? 'light') === 'light'
            return (
              <div key={i} className="relative min-w-0 flex-[0_0_100%]">
                <div
                  className="relative flex min-h-[420px] items-center"
                  style={{ background: bg ? undefined : 'var(--theme-primary)' }}
                >
                  {bg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={bg}
                      alt=""
                      aria-hidden
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-black/30" aria-hidden />
                  <Container
                    className={`relative ${
                      textLight ? 'text-white' : 'text-foreground'
                    }`}
                  >
                    <div className="max-w-3xl py-16">
                      {slide.headline ? (
                        <h2 className="text-3xl sm:text-4xl font-semibold leading-tight">
                          {slide.headline}
                        </h2>
                      ) : null}
                      {slide.subheadline ? (
                        <p className="mt-3 text-lg opacity-90">
                          {slide.subheadline}
                        </p>
                      ) : null}
                      {slide.ctaLabel ? (
                        <div className="mt-6">
                          <Button
                            variant={textLight ? 'inverted' : 'solid'}
                            href={slide.ctaLink || '/enquire'}
                          >
                            {slide.ctaLabel}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </Container>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {props.showArrows !== false ? (
        <>
          <button
            type="button"
            onClick={() => emblaApi?.scrollPrev()}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-foreground hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => emblaApi?.scrollNext()}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-foreground hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      ) : null}

      {props.showIndicators !== false ? (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
          <div className="flex gap-2">
            {slides.map((_, i) => (
              <button
                type="button"
                key={i}
                onClick={() => emblaApi?.scrollTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2 w-2 rounded-full transition ${
                  i === selected ? 'bg-white' : 'bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>
      ) : null}
    </Section>
  )
}
