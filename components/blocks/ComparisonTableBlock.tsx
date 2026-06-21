import { Check, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import * as LucideIcons from 'lucide-react'

import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'
import { cn } from '@/lib/utils'

type MediaLogo = { url?: string | null; alt?: string | null }

type Cell = {
  columnLabel?: string | null
  columnLogo?: MediaLogo | string | number | null
  cellValue?: string | null
  isHighlight?: boolean | null
}

type Row = {
  rowLabel?: string | null
  icon?: string | null
  values?: Cell[] | null
}

export type ComparisonTableBlockProps = {
  headline?: string | null
  subheadline?: string | null
  highlightColumnIndex?: number | null
  rows?: Row[] | null
  comparisonDisclaimer?: unknown
}

/**
 * Frontend safety net for HR3: if a cell mentions a "%" without saying
 * "indicative" anywhere, append "(indicative)" inline so it's never
 * presented as a guaranteed return.
 */
const enforceIndicative = (raw: string | null | undefined): string => {
  const s = raw ?? ''
  if (!s) return s
  if (s.includes('%') && !/indicative/i.test(s)) {
    return `${s} (indicative)`
  }
  return s
}

const resolveLogo = (m: Cell['columnLogo']): MediaLogo | null => {
  if (!m || typeof m !== 'object') return null
  const obj = m as { url?: string; alt?: string }
  return obj.url ? { url: obj.url, alt: obj.alt ?? '' } : null
}

const looksLikeCurrency = (s: string): boolean =>
  s.trim().startsWith('₹') || /\bRs\.?\b/i.test(s)

const isYes = (s: string): boolean => /^\s*yes\s*$/i.test(s)
const isNo = (s: string): boolean => /^\s*no\s*$/i.test(s)

/**
 * Look up a Lucide icon component by name (PascalCase). Returns null when
 * the name is missing or not a valid icon export.
 */
const getLucideIcon = (name?: string | null): LucideIcon | null => {
  if (!name || !name.trim()) return null
  const key = name.trim()
  const map = LucideIcons as unknown as Record<string, unknown>
  const candidate = map[key]
  if (typeof candidate === 'function' || typeof candidate === 'object') {
    return candidate as LucideIcon
  }
  return null
}

function CellContent({ value }: { value: string | null | undefined }) {
  const safe = enforceIndicative(value)
  if (!safe) return <span className="text-muted">—</span>
  if (isYes(safe)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
        <Check className="h-3.5 w-3.5" aria-hidden /> Yes
      </span>
    )
  }
  if (isNo(safe)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-800">
        <X className="h-3.5 w-3.5" aria-hidden /> No
      </span>
    )
  }
  if (looksLikeCurrency(safe)) {
    return <span className="tabular-nums">{safe}</span>
  }
  return <span>{safe}</span>
}

export function ComparisonTableBlock(props: ComparisonTableBlockProps) {
  const rows = (props.rows ?? []).filter((r) => r.rowLabel)
  if (rows.length === 0) return null

  // Use the first row to lock in column count + labels + logos.
  const headerCells = rows[0]!.values ?? []
  const colCount = headerCells.length
  const highlightCol =
    typeof props.highlightColumnIndex === 'number' &&
    props.highlightColumnIndex >= 0 &&
    props.highlightColumnIndex < colCount
      ? props.highlightColumnIndex
      : null

  return (
    <Section>
      <Container>
        {props.headline ? (
          <h2 className="text-2xl font-semibold sm:text-3xl">
            {props.headline}
          </h2>
        ) : null}
        {props.subheadline ? (
          <p className="mt-2 text-muted">{props.subheadline}</p>
        ) : null}

        <div className="relative mt-6 overflow-x-auto rounded-[var(--radius)] border border-border">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-foreground/[0.04]">
                <th
                  scope="col"
                  className="sticky left-0 z-10 min-w-[12rem] bg-foreground/[0.04] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted"
                >
                  Attribute
                </th>
                {headerCells.map((cell, i) => {
                  const isHighlighted = highlightCol === i
                  const logo = resolveLogo(cell.columnLogo)
                  return (
                    <th
                      key={i}
                      scope="col"
                      className={cn(
                        'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide',
                        isHighlighted
                          ? 'bg-primary/[0.08] text-primary'
                          : 'text-muted',
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        {logo?.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={logo.url}
                            alt={logo.alt ?? ''}
                            className="h-5 w-auto max-w-[60px] object-contain"
                          />
                        ) : null}
                        {cell.columnLabel}
                        {isHighlighted ? (
                          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wider text-white">
                            Focus
                          </span>
                        ) : null}
                      </span>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => {
                const Icon = getLucideIcon(row.icon)
                return (
                  <tr
                    key={ri}
                    className={cn(
                      'border-t border-border transition-colors hover:bg-foreground/[0.03]',
                      ri % 2 === 1 ? 'bg-foreground/[0.015]' : '',
                    )}
                  >
                    <th
                      scope="row"
                      className={cn(
                        'sticky left-0 z-10 px-4 py-3 text-left font-medium text-foreground',
                        ri % 2 === 1
                          ? 'bg-background/95'
                          : 'bg-background/95',
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        {Icon ? (
                          <Icon className="h-4 w-4 text-muted" aria-hidden />
                        ) : null}
                        {row.rowLabel}
                      </span>
                    </th>
                    {(row.values ?? []).map((v, vi) => {
                      const isHighlightedCol = highlightCol === vi
                      return (
                        <td
                          key={vi}
                          className={cn(
                            'px-4 py-3',
                            isHighlightedCol
                              ? 'bg-primary/[0.04]'
                              : '',
                            v.isHighlight
                              ? 'font-semibold text-primary'
                              : 'text-foreground',
                          )}
                        >
                          <CellContent value={v.cellValue} />
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {props.comparisonDisclaimer ? (
          <div className="mt-4 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-4 text-sm text-muted">
            <RichTextRenderer content={props.comparisonDisclaimer} />
          </div>
        ) : null}
      </Container>
    </Section>
  )
}
