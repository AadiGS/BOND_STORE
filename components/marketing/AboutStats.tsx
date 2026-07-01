'use client'

/**
 * AboutStats — three large headline numbers for /about, with scroll-triggered
 * count-up animation and a soft highlight when the section enters the
 * viewport. Client-side because it uses IntersectionObserver + RAF.
 *
 * Each stat is split into:
 *   - prefix   (e.g. "₹") — rendered at the same size as the digits
 *   - value    (animated digits)
 *   - suffix   (e.g. "+", "Cr+") — rendered at a smaller size with baseline
 *              alignment so the visual "weight" sits on the number, not the
 *              tail. This prevents long suffixes like "Cr+" from wrapping
 *              under the number in narrow grid cells.
 */

import { useEffect, useMemo, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

const ANIM_DURATION_MS = 1400
const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t)

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

type Stat = {
  /** Number to animate up to. */
  value: number
  /** Inline prefix rendered at the same display size — e.g. "₹". */
  prefix?: string
  /** Inline suffix rendered at smaller size — e.g. "+", "Cr+". */
  suffix?: string
  /** Optional thousands separator override; defaults to en-IN grouping. */
  decimals?: number
  label: string
}

const formatNumber = (n: number, decimals = 0): string =>
  n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

function StatTile({
  stat,
  shouldAnimate,
  inView,
  delayMs = 0,
}: {
  stat: Stat
  shouldAnimate: boolean
  inView: boolean
  delayMs?: number
}) {
  const [display, setDisplay] = useState<number>(shouldAnimate ? 0 : stat.value)
  const startedRef = useRef(false)
  const rafIdRef = useRef<number | null>(null)

  useEffect(() => {
    if (!shouldAnimate) {
      setDisplay(stat.value)
      return
    }
    if (!inView || startedRef.current) return
    startedRef.current = true

    const start = performance.now()
    const tick = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(1, elapsed / ANIM_DURATION_MS)
      const eased = easeOutQuad(progress)
      setDisplay(stat.value * eased)
      if (progress < 1) {
        rafIdRef.current = window.requestAnimationFrame(tick)
      } else {
        setDisplay(stat.value)
        rafIdRef.current = null
      }
    }
    rafIdRef.current = window.requestAnimationFrame(tick)

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current)
      }
    }
  }, [inView, shouldAnimate, stat.value])

  const shown = formatNumber(display, stat.decimals ?? 0)

  return (
    <div
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn(
        'group text-center transition-all duration-700 ease-out will-change-transform',
        inView
          ? 'translate-y-0 opacity-100'
          : 'translate-y-3 opacity-0',
      )}
    >
      {/*
        The whole number is a single nowrap line. font-size scales with
        viewport. The suffix is set in em so it scales relative to the digit
        size, and aligned to the baseline so "Cr+" sits on the number's
        baseline rather than below it.
      */}
      <p
        className={cn(
          'font-fraunces font-semibold leading-[0.95] tracking-tight text-foreground whitespace-nowrap',
          // Responsive type: clamp keeps "₹150 Cr+" on one line at all sizes.
          'text-[clamp(2.75rem,7.5vw,5.25rem)]',
        )}
      >
        {stat.prefix ? (
          <span aria-hidden className="mr-[0.04em]">
            {stat.prefix}
          </span>
        ) : null}
        <span>{shown}</span>
        {stat.suffix ? (
          <span
            aria-hidden
            className="ml-[0.08em] align-baseline text-[0.42em] font-semibold uppercase tracking-[0.06em] text-foreground/80"
          >
            {stat.suffix}
          </span>
        ) : null}
        {/* Accessible label: the prefix + full value + suffix as a single SR string. */}
        <span className="sr-only">
          {stat.prefix ?? ''}
          {shown}
          {stat.suffix ? ` ${stat.suffix}` : ''} {stat.label}
        </span>
      </p>
      <p
        className={cn(
          'mt-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] sm:text-xs',
          inView ? 'text-muted' : 'text-muted/0',
          'transition-colors duration-700 delay-200',
        )}
      >
        {stat.label}
      </p>
    </div>
  )
}

export function AboutStats() {
  const stats: Stat[] = useMemo(
    () => [
      { value: 14, label: 'Years independent practice' },
      { value: 75, label: 'Families advised' },
      {
        value: 150,
        prefix: '₹',
        suffix: 'Cr+',
        label: 'Cumulative transactions',
      },
    ],
    [],
  )

  const rootRef = useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    setReduceMotion(prefersReducedMotion())
  }, [])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (reduceMotion) {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.3, rootMargin: '0px 0px -10% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduceMotion])

  const shouldAnimate = !reduceMotion

  return (
    <div
      ref={rootRef}
      className={cn(
        'relative mx-auto max-w-[60rem] rounded-3xl px-2 py-10 transition-all duration-1000 ease-out sm:py-14',
        inView
          ? 'bg-foreground/[0.015] shadow-[0_30px_60px_-40px_rgba(14,42,92,0.18)]'
          : 'bg-transparent',
      )}
    >
      <div className="grid grid-cols-1 gap-y-12 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-0">
        {stats.map((s, i) => (
          <div key={s.label} className="flex flex-col items-center">
            <StatTile
              stat={s}
              shouldAnimate={shouldAnimate}
              inView={inView}
              delayMs={inView ? i * 150 : 0}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
