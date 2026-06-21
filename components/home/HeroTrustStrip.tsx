'use client'

import { useEffect, useRef, useState } from 'react'

type Stat = {
  /** Display value, e.g. "50+", "200+", "₹500 Cr". The numeric core animates. */
  value: string
  label: string
}

type Props = {
  stats: Stat[]
  className?: string
}

const ANIM_DURATION_MS = 1400
const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t)

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Split "50+" → { prefix: "", num: 50, decimals: 0, suffix: "+" }.
 * Returns null for non-numeric values (which render as-is).
 */
const parseNumeric = (
  raw: string,
): { prefix: string; num: number; decimals: number; suffix: string } | null => {
  const m = /^([^\d-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/.exec(raw.trim())
  if (!m) return null
  const prefix = m[1] ?? ''
  const numericPart = m[2] ?? ''
  const suffix = m[3] ?? ''
  const cleaned = numericPart.replace(/,/g, '')
  const num = Number(cleaned)
  if (!Number.isFinite(num)) return null
  const dotAt = cleaned.indexOf('.')
  const decimals = dotAt === -1 ? 0 : cleaned.length - dotAt - 1
  return { prefix, num, decimals, suffix }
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

export function HeroTrustStrip({ stats, className }: Props) {
  const dlRef = useRef<HTMLDListElement | null>(null)
  const [reduceMotion, setReduceMotion] = useState(false)
  useEffect(() => {
    setReduceMotion(prefersReducedMotion())
  }, [])
  const animate = !reduceMotion

  return (
    <dl
      ref={dlRef}
      className={`grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4 sm:gap-x-10 ${className ?? ''}`}
    >
      {stats.map((s) => {
        const parsed = parseNumeric(s.value)
        return (
          <div key={s.label} className="min-w-0">
            <dt className="text-[0.65rem] uppercase tracking-wider text-muted">
              {s.label}
            </dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums text-primary sm:text-4xl">
              {parsed ? (
                <>
                  {parsed.prefix}
                  <AnimatedNumber
                    target={parsed.num}
                    decimals={parsed.decimals}
                    shouldAnimate={animate}
                    rootRef={dlRef}
                  />
                  {parsed.suffix}
                </>
              ) : (
                s.value
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
