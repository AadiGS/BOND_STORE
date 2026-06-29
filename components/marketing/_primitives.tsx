/**
 * Shared marketing-page primitives.
 *
 * These exist so the long bespoke Mutual Funds / Other Products pages stay
 * readable — repetitive section shells, eyebrows, numbered steps, and risk
 * cards are pulled into single components.
 *
 * All server-rendered. No 'use client' here. If a child needs
 * interactivity, the page imports a client component separately.
 */

import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/* ───────────────────────── Section wrapper ───────────────────────── */

type SectionTone = 'plain' | 'tint' | 'accent'

type MarketingSectionProps = {
  id?: string
  tone?: SectionTone
  /** Vertical padding intensity. lg = 6rem+, md = 4rem, sm = 2.5rem. */
  pad?: 'sm' | 'md' | 'lg' | 'xl'
  children: ReactNode
  className?: string
  /**
   * When true, content is NOT wrapped in a max-width container. Use for
   * sections that need full-bleed backgrounds with inner constraints.
   */
  fullBleed?: boolean
}

const PAD: Record<NonNullable<MarketingSectionProps['pad']>, string> = {
  sm: 'py-8 sm:py-12 lg:py-14',
  md: 'py-12 sm:py-16 lg:py-20',
  lg: 'py-14 sm:py-20 lg:py-28',
  xl: 'py-16 sm:py-24 lg:py-32',
}

const TONE: Record<SectionTone, string> = {
  plain: 'bg-background',
  tint: 'bg-foreground/[0.025]',
  accent: 'bg-primary text-white',
}

export function MarketingSection({
  id,
  tone = 'plain',
  pad = 'lg',
  children,
  className,
  fullBleed = false,
}: MarketingSectionProps) {
  return (
    <section
      id={id}
      className={cn(PAD[pad], TONE[tone], 'relative', className)}
    >
      {fullBleed ? (
        children
      ) : (
        <div className="mx-auto w-full max-w-[80rem] px-4 sm:px-6 lg:px-8">
          {children}
        </div>
      )}
    </section>
  )
}

/* ───────────────────────── Typography ───────────────────────── */

export function Eyebrow({
  children,
  tone = 'primary',
}: {
  children: ReactNode
  tone?: 'primary' | 'muted' | 'inverted'
}) {
  const map = {
    primary: 'text-primary',
    muted: 'text-muted',
    inverted: 'text-white/80',
  }
  return (
    <p
      className={cn(
        'text-xs font-semibold uppercase tracking-[0.18em]',
        map[tone],
      )}
    >
      {children}
    </p>
  )
}

export function DisplayHeading({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <h1
      className={cn(
        'font-fraunces text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl xl:text-[4.5rem]',
        className,
      )}
    >
      {children}
    </h1>
  )
}

export function SectionHeading({
  children,
  align = 'left',
  inverted = false,
  className,
}: {
  children: ReactNode
  align?: 'left' | 'center'
  inverted?: boolean
  className?: string
}) {
  return (
    <h2
      className={cn(
        'text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem]',
        inverted ? 'text-white' : 'text-foreground',
        align === 'center' ? 'text-center' : 'text-left',
        className,
      )}
    >
      {children}
    </h2>
  )
}

export function ProseBody({
  children,
  size = 'md',
  align = 'left',
  inverted = false,
  className,
}: {
  children: ReactNode
  size?: 'md' | 'lg'
  align?: 'left' | 'center'
  inverted?: boolean
  className?: string
}) {
  return (
    <p
      className={cn(
        size === 'lg'
          ? 'text-lg leading-[1.7] sm:text-xl'
          : 'text-base leading-[1.7] sm:text-lg',
        inverted ? 'text-white/85' : 'text-muted',
        align === 'center' ? 'text-center' : 'text-left',
        'max-w-[70ch]',
        className,
      )}
    >
      {children}
    </p>
  )
}

/* ───────────────────────── Numbered process step ───────────────────────── */

export function NumberedStep({
  index,
  title,
  body,
}: {
  index: number
  title: string
  body: string
}) {
  return (
    <div className="relative flex flex-col gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary bg-background text-base font-semibold text-primary">
        {index}
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-muted">{body}</p>
    </div>
  )
}

/* ───────────────────────── Risk / value-prop card ───────────────────────── */

import type { LucideIcon } from 'lucide-react'

export function FeatureCard({
  icon: Icon,
  title,
  body,
}: {
  icon: LucideIcon
  title: string
  body: string
}) {
  return (
    <div className="group flex flex-col gap-3 rounded-2xl border border-border bg-background p-6 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/[0.08] text-primary transition group-hover:bg-primary group-hover:text-white">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-muted">{body}</p>
    </div>
  )
}

/* ───────────────────────── Risk spectrum bar ───────────────────────── */

export function RiskBar({
  level,
  inverted = false,
}: {
  /** 0 (lowest) to 4 (highest) */
  level: 0 | 1 | 2 | 3 | 4
  inverted?: boolean
}) {
  const labels = ['Lower', 'Lower-mid', 'Mid', 'Upper-mid', 'Higher']
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[0.65rem] uppercase tracking-wider text-muted">
        <span>Lower risk</span>
        <span>Higher risk</span>
      </div>
      <div
        className={cn(
          'relative h-1.5 w-full overflow-hidden rounded-full',
          inverted ? 'bg-white/20' : 'bg-foreground/[0.08]',
        )}
      >
        <div
          className="absolute top-0 h-full rounded-full bg-primary"
          style={{ left: '0', width: `${(level + 1) * 20}%` }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
          style={{ left: `${(level + 0.5) * 20}%` }}
          aria-hidden
        >
          <div className="h-3 w-3 rounded-full border-2 border-primary bg-background" />
        </div>
      </div>
      <p className="text-xs text-muted">Risk profile: {labels[level]}</p>
    </div>
  )
}

/* ───────────────────────── Pull-quote ───────────────────────── */

export function PullQuote({
  children,
  attribution,
}: {
  children: ReactNode
  attribution?: string
}) {
  return (
    <blockquote className="relative rounded-2xl border-l-4 border-primary bg-foreground/[0.02] px-6 py-5">
      <p className="font-fraunces text-lg italic leading-relaxed text-foreground sm:text-xl">
        &ldquo;{children}&rdquo;
      </p>
      {attribution ? (
        <footer className="mt-3 text-xs uppercase tracking-wider text-muted">
          — {attribution}
        </footer>
      ) : null}
    </blockquote>
  )
}

/* ───────────────────────── Callout box ───────────────────────── */

export function Callout({
  icon: Icon,
  tone = 'neutral',
  title,
  children,
}: {
  icon?: LucideIcon
  tone?: 'neutral' | 'warning' | 'info'
  title?: string
  children: ReactNode
}) {
  const toneClass = {
    neutral: 'border-border bg-foreground/[0.025] text-foreground',
    warning: 'border-amber-300 bg-amber-50 text-amber-900',
    info: 'border-primary/30 bg-primary/[0.04] text-foreground',
  }[tone]
  return (
    <aside
      className={cn(
        'flex gap-4 rounded-2xl border p-5 text-sm leading-relaxed sm:p-6',
        toneClass,
      )}
    >
      {Icon ? (
        <Icon className="mt-0.5 h-5 w-5 flex-none" aria-hidden />
      ) : null}
      <div className="min-w-0 flex-1 space-y-2">
        {title ? (
          <p className="text-sm font-semibold uppercase tracking-wide">
            {title}
          </p>
        ) : null}
        <div>{children}</div>
      </div>
    </aside>
  )
}
