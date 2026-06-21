'use client'

import { useEffect, useRef, useState } from 'react'

import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

type Stat = {
  value?: string | null
  prefix?: string | null
  suffix?: string | null
  label?: string | null
}

export type StatsCountersBlockProps = {
  headline?: string | null
  stats?: Stat[] | null
  layout?: 'grid_2' | 'grid_3' | 'grid_4' | null
  animate?: boolean | null
}

const COLS: Record<string, string> = {
  grid_2: 'sm:grid-cols-2',
  grid_3: 'sm:grid-cols-3',
  grid_4: 'sm:grid-cols-4',
}

const ANIM_DURATION_MS = 1200

const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t)

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Parse the raw stat value into an animatable shape:
 *   { inlinePrefix, value, decimals, inlineSuffix }
 *
 * "₹50,000"  → { inlinePrefix: "₹", value: 50000, decimals: 0, inlineSuffix: "" }
 * "50000+"   → { inlinePrefix: "",  value: 50000, decimals: 0, inlineSuffix: "+" }
 * "8.87%"    → { inlinePrefix: "",  value: 8.87,  decimals: 2, inlineSuffix: "%" }
 * "AAA"      → null   (not numeric anywhere; render as-is)
 * "Direct"   → null
 *
 * Inline prefix/suffix wrap the animating digits so symbols stay visible
 * throughout the count-up — separate from the schema's own prefix/suffix
 * fields which the admin can also use.
 */
const parseNumeric = (
  raw: string | null | undefined,
): {
  inlinePrefix: string
  value: number
  decimals: number
  inlineSuffix: string
} | null => {
  if (raw === null || raw === undefined) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  // Match: leading non-digit chars, optional sign, digits (with commas),
  // optional decimal portion, trailing non-digit chars.
  const m = /^([^\d-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/.exec(trimmed)
  if (!m) return null
  const inlinePrefix = m[1] ?? ''
  const numericPart = m[2] ?? ''
  const inlineSuffix = m[3] ?? ''
  const cleaned = numericPart.replace(/,/g, '')
  const n = Number(cleaned)
  if (!Number.isFinite(n)) return null
  const dotAt = cleaned.indexOf('.')
  const decimals = dotAt === -1 ? 0 : cleaned.length - dotAt - 1
  return { inlinePrefix, value: n, decimals, inlineSuffix }
}

const formatValue = (n: number, decimals: number): string =>
  n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

function AnimatedNumber({
  target,
  decimals,
  shouldAnimate,
  rootRef,
}: {
  target: number
  decimals: number
  shouldAnimate: boolean
  rootRef: React.RefObject<HTMLElement | null>
}) {
  const [display, setDisplay] = useState<number>(shouldAnimate ? 0 : target)
  const rafIdRef = useRef<number | null>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    if (!shouldAnimate) {
      setDisplay(target)
      return
    }
    const el = rootRef.current
    if (!el) {
      // Fallback: animate immediately if there's no root to observe.
      runAnimation()
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !startedRef.current) {
            startedRef.current = true
            runAnimation()
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(el)

    function runAnimation() {
      const start = performance.now()
      const tick = (now: number) => {
        const elapsed = now - start
        const progress = Math.min(1, elapsed / ANIM_DURATION_MS)
        const eased = easeOutQuad(progress)
        setDisplay(target * eased)
        if (progress < 1) {
          rafIdRef.current = window.requestAnimationFrame(tick)
        } else {
          setDisplay(target)
          rafIdRef.current = null
        }
      }
      rafIdRef.current = window.requestAnimationFrame(tick)
    }

    return () => {
      observer.disconnect()
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, decimals, shouldAnimate])

  return <>{formatValue(display, decimals)}</>
}

export function StatsCountersBlock(props: StatsCountersBlockProps) {
  const stats = props.stats ?? []
  const containerRef = useRef<HTMLDListElement | null>(null)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    setReduceMotion(prefersReducedMotion())
  }, [])

  if (stats.length === 0) return null

  // `animate` defaults to true when the field is unset.
  const animateEnabled = props.animate !== false && !reduceMotion

  return (
    <Section>
      <Container>
        {props.headline ? (
          <h2 className="text-center text-2xl font-semibold sm:text-3xl">
            {props.headline}
          </h2>
        ) : null}
        <dl
          ref={containerRef}
          className={`mt-8 grid grid-cols-1 gap-6 ${
            COLS[props.layout ?? 'grid_3']
          }`}
        >
          {stats.map((s, i) => {
            const parsed = parseNumeric(s.value)
            return (
              <div key={i} className="text-center">
                <dt className="text-4xl font-semibold text-primary">
                  {s.prefix}
                  {parsed ? (
                    <>
                      {parsed.inlinePrefix}
                      <AnimatedNumber
                        target={parsed.value}
                        decimals={parsed.decimals}
                        shouldAnimate={animateEnabled}
                        rootRef={containerRef}
                      />
                      {parsed.inlineSuffix}
                    </>
                  ) : (
                    s.value
                  )}
                  {s.suffix}
                </dt>
                {s.label ? (
                  <dd className="mt-2 text-sm uppercase tracking-wide text-muted">
                    {s.label}
                  </dd>
                ) : null}
              </div>
            )
          })}
        </dl>
      </Container>
    </Section>
  )
}
