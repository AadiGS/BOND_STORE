import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Props = {
  value: ReactNode
  prefix?: string
  suffix?: string
  /** Optional descriptor (e.g. "per annum", "indicative price"). */
  label?: string
  /** Tooltip text — defaults to the standard indicative methodology line. */
  tooltipText?: string
  /** Visual scale. */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Marker display: pill (default) sits below value, inline goes after suffix, asterisk is a "*" superscript. */
  marker?: 'pill' | 'asterisk' | 'inline'
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<Props['size']>, string> = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
  xl: 'text-3xl sm:text-4xl',
}

const DEFAULT_TOOLTIP =
  'Indicative — sourced as of the previous trading day and subject to change. Actual transaction price may differ.'

/**
 * HR3 enforcer: every price / yield / coupon / rate routes through this
 * component so an indicative marker is always visible. The pill sits on its
 * own line below the value to avoid horizontal overflow in narrow cards.
 */
export function IndicativeValue({
  value,
  prefix,
  suffix,
  label,
  tooltipText = DEFAULT_TOOLTIP,
  size = 'md',
  marker = 'pill',
  className,
}: Props) {
  const numberClass = cn(
    'font-semibold tabular-nums leading-tight',
    SIZE_CLASSES[size],
  )
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <span className="inline-flex flex-wrap items-baseline gap-1">
        <span className={numberClass}>
          {prefix}
          {value}
          {suffix}
        </span>
        {marker === 'asterisk' ? (
          <abbr title={tooltipText} className="text-xs text-muted no-underline">
            *
          </abbr>
        ) : marker === 'inline' ? (
          <span
            className="text-[0.55rem] italic text-muted/70"
            title={tooltipText}
          >
            ind.
          </span>
        ) : null}
      </span>
      {marker === 'pill' ? (
        <span
          className="mt-0.5 inline-flex w-fit max-w-full items-center gap-0.5 text-[0.55rem] italic leading-none text-muted/70"
          title={tooltipText}
        >
          <span className="inline-block h-1 w-1 rounded-full bg-muted/40" />
          indicative
        </span>
      ) : null}
      {label ? (
        <span className="mt-1 text-[0.65rem] uppercase tracking-wide text-muted">
          {label}
        </span>
      ) : null}
    </div>
  )
}
