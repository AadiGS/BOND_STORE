'use client'

/**
 * Custom UI field that sits at the top of the Layout tab on Pages.
 *
 * Pick a block type, pick where it lands, click Insert — the block gets
 * spliced into the `layout` blocks array at that exact index via Payload's
 * own form dispatch (`useForm().addFieldRow`), so the rest of the blocks UI
 * (drag-reorder, edit-in-place, validation, the ⋯ menu) keeps working
 * unchanged.
 *
 * This replaces the previous CSS-only `+` indicator between rows, which
 * looked clickable but wasn't.
 */

import { useForm, useFormFields } from '@payloadcms/ui'
import React, { useMemo, useState } from 'react'

type BlockChoice = {
  type: string
  label: string
  hint: string
}

const BLOCK_CHOICES: BlockChoice[] = [
  { type: 'hero', label: 'Hero', hint: 'Headline + subhead + CTA' },
  {
    type: 'hero-carousel',
    label: 'Hero Carousel',
    hint: 'Auto-rotating slide deck',
  },
  { type: 'text-block', label: 'Text Block', hint: 'Rich text body copy' },
  {
    type: 'two-column',
    label: 'Two-Column',
    hint: 'Image + text side by side',
  },
  { type: 'cta-banner', label: 'CTA Banner', hint: 'Boxed call to action' },
  {
    type: 'stats-counters',
    label: 'Stats Counters',
    hint: 'Animated number stats',
  },
  { type: 'logo-strip', label: 'Logo Strip', hint: 'Row of partner logos' },
  {
    type: 'comparison-table',
    label: 'Comparison Table',
    hint: 'Side-by-side columns',
  },
  {
    type: 'calculator-embed',
    label: 'Calculator',
    hint: 'SIP / FD / Bond yield embed',
  },
  {
    type: 'testimonials',
    label: 'Testimonials',
    hint: 'Customer quotes carousel',
  },
  { type: 'image-gallery', label: 'Image Gallery', hint: 'Grid of images' },
  {
    type: 'featured-by-tag',
    label: 'Featured by Tag',
    hint: 'Auto-pull products by tag',
  },
  {
    type: 'featured-by-id',
    label: 'Featured by ID',
    hint: 'Hand-picked products',
  },
  { type: 'faq-accordion', label: 'FAQ Accordion', hint: 'Expandable Q&A' },
]

const BLOCK_LABELS: Record<string, string> = Object.fromEntries(
  BLOCK_CHOICES.map((b) => [b.type, b.label]),
)

type LayoutRowSummary = { blockType?: string }

const useLayoutRowSummaries = (): LayoutRowSummary[] =>
  useFormFields(([fields]) => {
    const layoutField = fields?.['layout'] as { rows?: unknown[] } | undefined
    const rowCount = Array.isArray(layoutField?.rows)
      ? layoutField!.rows!.length
      : 0
    const out: LayoutRowSummary[] = []
    for (let i = 0; i < rowCount; i++) {
      const typeField = fields?.[`layout.${i}.blockType`] as
        | { value?: unknown }
        | undefined
      out.push({ blockType: typeField?.value as string | undefined })
    }
    return out
  })

const PALETTE = {
  border: 'var(--theme-elevation-200)',
  surface: 'var(--theme-elevation-50)',
  surfaceAlt: 'var(--theme-elevation-100)',
  text: 'var(--theme-elevation-900)',
  muted: 'var(--theme-elevation-500)',
  accent: 'var(--theme-elevation-800)',
  primary: '#1A2B6D',
  primaryText: '#FFFFFF',
}

export const BlockInserter: React.FC = () => {
  const { addFieldRow } = useForm()
  const rows = useLayoutRowSummaries()
  const [selectedType, setSelectedType] = useState<string>('hero')
  // -1 means "at top"; otherwise insert AFTER this index. Default to bottom.
  const [position, setPosition] = useState<number>(rows.length - 1)
  const [flash, setFlash] = useState<string | null>(null)

  const positionOptions = useMemo(() => {
    const opts: { value: number; label: string }[] = [
      { value: -1, label: 'At top (position 1)' },
    ]
    rows.forEach((r, i) => {
      const label = (r.blockType && BLOCK_LABELS[r.blockType]) || '?'
      const next = i + 2
      opts.push({
        value: i,
        label: `After block ${i + 1} (${label}) — becomes position ${next}`,
      })
    })
    if (rows.length === 0) {
      opts[0] = { value: -1, label: 'First block' }
    }
    return opts
  }, [rows])

  // Keep position valid if the row count changes (e.g. user deletes a block).
  const clampedPosition = useMemo(() => {
    if (rows.length === 0) return -1
    const max = rows.length - 1
    return Math.min(Math.max(position, -1), max)
  }, [position, rows.length])

  const insert = () => {
    // rowIndex semantics for Payload's addFieldRow:
    //   undefined / out-of-range → append at end
    //   0 → prepend at top
    //   N → insert at index N (existing row at N shifts down)
    // Our `position` is "after which existing block":
    //   -1 → insert at index 0 (top)
    //   k  → insert at index k+1 (after block k)
    const rowIndex = clampedPosition === -1 ? 0 : clampedPosition + 1
    addFieldRow({
      path: 'layout',
      schemaPath: 'pages.layout',
      rowIndex,
      blockType: selectedType,
    })
    const typeLabel = BLOCK_LABELS[selectedType] ?? selectedType
    const humanPos = rowIndex + 1
    setFlash(`Inserted ${typeLabel} at position ${humanPos}.`)
    window.setTimeout(() => setFlash(null), 3000)
    // Move position to "after the block we just inserted" so consecutive
    // inserts walk down the page rather than stacking on the same spot.
    setPosition(rowIndex)
  }

  return (
    <div
      style={{
        border: `1px solid ${PALETTE.border}`,
        borderRadius: 4,
        padding: 14,
        marginBottom: 16,
        background: PALETTE.surface,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <h4 style={{ margin: 0, fontSize: 13, color: PALETTE.text }}>
          Insert block
        </h4>
        <span style={{ fontSize: 11, color: PALETTE.muted }}>
          Pick type, pick where, click Insert.
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: 6,
          marginBottom: 12,
        }}
      >
        {BLOCK_CHOICES.map((b) => {
          const active = selectedType === b.type
          return (
            <button
              key={b.type}
              type="button"
              onClick={() => setSelectedType(b.type)}
              title={b.hint}
              style={{
                textAlign: 'left',
                padding: '8px 10px',
                borderRadius: 4,
                border: `1px solid ${active ? PALETTE.primary : PALETTE.border}`,
                background: active ? PALETTE.primary : PALETTE.surfaceAlt,
                color: active ? PALETTE.primaryText : PALETTE.text,
                cursor: 'pointer',
                fontSize: 12,
                lineHeight: 1.3,
              }}
            >
              <div style={{ fontWeight: 600 }}>{b.label}</div>
              <div
                style={{
                  fontSize: 11,
                  marginTop: 2,
                  color: active ? PALETTE.primaryText : PALETTE.muted,
                  opacity: active ? 0.85 : 1,
                }}
              >
                {b.hint}
              </div>
            </button>
          )
        })}
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <label
          htmlFor="block-inserter-position"
          style={{ fontSize: 12, color: PALETTE.muted }}
        >
          Position:
        </label>
        <select
          id="block-inserter-position"
          value={clampedPosition}
          onChange={(e) => setPosition(Number(e.target.value))}
          style={{
            padding: '6px 8px',
            borderRadius: 4,
            border: `1px solid ${PALETTE.border}`,
            background: PALETTE.surfaceAlt,
            color: PALETTE.text,
            fontSize: 12,
            flex: '1 1 220px',
          }}
        >
          {positionOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={insert}
          style={{
            padding: '8px 14px',
            borderRadius: 4,
            border: 'none',
            background: PALETTE.primary,
            color: PALETTE.primaryText,
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Insert
        </button>
      </div>

      {flash ? (
        <div
          role="status"
          style={{
            marginTop: 10,
            fontSize: 12,
            color: PALETTE.accent,
            background: PALETTE.surfaceAlt,
            padding: '6px 8px',
            borderRadius: 4,
          }}
        >
          {flash}
        </div>
      ) : null}
    </div>
  )
}

export default BlockInserter
