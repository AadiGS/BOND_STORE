'use client'

import { useFormFields } from '@payloadcms/ui'
import React from 'react'

import { extractPlainText } from '../../lib/text-utils'

const BLOCK_LABELS: Record<string, string> = {
  hero: 'Hero',
  'hero-carousel': 'Hero Carousel',
  'featured-by-tag': 'Featured by Tag',
  'featured-by-id': 'Featured by ID',
  'text-block': 'Text Block',
  'two-column': 'Two-Column',
  'faq-accordion': 'FAQ Accordion',
  'cta-banner': 'CTA Banner',
  'stats-counters': 'Stats Counters',
  'logo-strip': 'Logo Strip',
  'comparison-table': 'Comparison Table',
  'calculator-embed': 'Calculator',
  testimonials: 'Testimonials',
  'image-gallery': 'Image Gallery',
}

type Row = {
  index: number
  blockType?: string
  blockName?: string
  data: Record<string, unknown>
}

const truncate = (s: string, max = 60): string =>
  s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`

const arrayLen = (v: unknown): number | undefined =>
  Array.isArray(v) ? v.length : undefined

const summarize = (blockType: string | undefined, data: Record<string, unknown>): string => {
  if (!blockType) return ''
  switch (blockType) {
    case 'hero':
    case 'cta-banner':
      return (data.headline as string) || '(no headline)'
    case 'hero-carousel': {
      const n = arrayLen(data.slides)
      return n !== undefined ? `${n} slide${n === 1 ? '' : 's'}` : '(no slides yet)'
    }
    case 'featured-by-tag': {
      const src = (data.sourceCollection as string) || '?'
      const headline = (data.headline as string) || ''
      return headline ? `${headline} (${src})` : `from ${src}`
    }
    case 'featured-by-id': {
      const b = arrayLen(data.bonds) ?? 0
      const m = arrayLen(data.mutualFunds) ?? 0
      const o = arrayLen(data.otherProducts) ?? 0
      return `${b} bond${b === 1 ? '' : 's'}, ${m} MF, ${o} other`
    }
    case 'text-block': {
      const text = extractPlainText(data.content)
      return text ? truncate(text, 80) : '(empty)'
    }
    case 'two-column': {
      const l = (data.leftContent as { type?: string } | undefined)?.type
      const r = (data.rightContent as { type?: string } | undefined)?.type
      return `${l || '?'} / ${r || '?'}`
    }
    case 'faq-accordion': {
      const source = (data.source as string) === 'manual' ? 'manual' : 'from collection'
      const n = arrayLen(data.manualFAQs) ?? arrayLen(data.faqs)
      return n !== undefined ? `${source}, ${n}` : source
    }
    case 'stats-counters': {
      const n = arrayLen(data.stats)
      return n !== undefined ? `${n} stat${n === 1 ? '' : 's'}` : '(empty)'
    }
    case 'logo-strip': {
      const n = arrayLen(data.logos)
      return n !== undefined ? `${n} logo${n === 1 ? '' : 's'}` : '(empty)'
    }
    case 'comparison-table': {
      const n = arrayLen(data.rows)
      return n !== undefined ? `${n} row${n === 1 ? '' : 's'}` : '(empty)'
    }
    case 'calculator-embed':
      return (data.calculatorType as string) || '(no type)'
    case 'testimonials': {
      const n = arrayLen(data.testimonials)
      return n !== undefined ? `${n} testimonial${n === 1 ? '' : 's'}` : '(empty)'
    }
    case 'image-gallery': {
      const n = arrayLen(data.images)
      return n !== undefined ? `${n} image${n === 1 ? '' : 's'}` : '(empty)'
    }
    default:
      return ''
  }
}

type FormFieldShape = { value?: unknown; rows?: unknown[] }
type FieldsState = Record<string, FormFieldShape | undefined>

const buildRows = (fields: FieldsState): Row[] => {
  const layoutField = fields['layout']
  const rowCount = Array.isArray(layoutField?.rows) ? layoutField!.rows!.length : 0
  if (rowCount === 0) return []

  // Group nested field paths by their top-level row index.
  const dataByIndex: Map<number, Record<string, unknown>> = new Map()
  for (const [key, field] of Object.entries(fields)) {
    if (!key.startsWith('layout.')) continue
    const rest = key.slice('layout.'.length)
    const dot = rest.indexOf('.')
    if (dot === -1) continue
    const idx = Number(rest.slice(0, dot))
    if (!Number.isFinite(idx)) continue
    const subPath = rest.slice(dot + 1)
    const bucket = dataByIndex.get(idx) ?? {}
    // Only direct subfields are useful for the outline; ignore deeper nesting.
    if (!subPath.includes('.')) {
      bucket[subPath] = field?.value
    } else {
      // For arrays (e.g. layout.0.slides.0.headline) keep a coarse count.
      const arrayName = subPath.slice(0, subPath.indexOf('.'))
      bucket[arrayName] = layoutField // sentinel; replaced below
    }
    dataByIndex.set(idx, bucket)
  }

  // Fix up coarse array counts by inspecting layoutField.rows-like markers.
  // For each `layout.${idx}.${arrayName}` field, payload tracks its rows.
  for (const [idx, bucket] of dataByIndex) {
    for (const [name] of Object.entries(bucket)) {
      const arrayField = fields[`layout.${idx}.${name}`]
      if (Array.isArray(arrayField?.rows)) {
        bucket[name] = arrayField!.rows
      }
    }
  }

  const rows: Row[] = []
  for (let i = 0; i < rowCount; i++) {
    const data = dataByIndex.get(i) ?? {}
    rows.push({
      index: i,
      blockType: data.blockType as string | undefined,
      blockName: data.blockName as string | undefined,
      data,
    })
  }
  return rows
}

const PALETTE = {
  border: 'var(--theme-elevation-200)',
  surface: 'var(--theme-elevation-50)',
  text: 'var(--theme-elevation-900)',
  muted: 'var(--theme-elevation-500)',
  accent: 'var(--theme-elevation-800)',
}

export const PageOutline: React.FC = () => {
  const rows = useFormFields(([fields]) => buildRows(fields as FieldsState))
  const status = useFormFields(([fields]) => fields['status']?.value as string | undefined)
  const title = useFormFields(([fields]) => fields['title']?.value as string | undefined)

  return (
    <div
      style={{
        border: `1px solid ${PALETTE.border}`,
        borderRadius: 4,
        padding: 12,
        marginTop: 16,
        background: PALETTE.surface,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h4 style={{ margin: 0, fontSize: 13 }}>Page Outline</h4>
        <span
          style={{
            fontSize: 11,
            padding: '2px 6px',
            borderRadius: 3,
            background: status === 'published' ? '#1A2B6D' : 'var(--theme-elevation-200)',
            color: status === 'published' ? '#FFFFFF' : PALETTE.muted,
            textTransform: 'capitalize',
          }}
        >
          {status || 'draft'}
        </span>
      </div>
      {title ? (
        <div style={{ fontSize: 12, color: PALETTE.muted, marginTop: 4 }}>
          {truncate(title, 50)}
        </div>
      ) : null}

      <div style={{ marginTop: 12 }}>
        {rows.length === 0 ? (
          <p style={{ fontSize: 12, color: PALETTE.muted, margin: 0 }}>
            No blocks yet. Add one under the Layout tab.
          </p>
        ) : (
          <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
            {rows.map((r) => {
              const typeLabel =
                (r.blockType && BLOCK_LABELS[r.blockType]) || r.blockType || '?'
              const summary = summarize(r.blockType, r.data)
              return (
                <li
                  key={r.index}
                  style={{ marginBottom: 6, lineHeight: 1.35, color: PALETTE.text }}
                >
                  <span style={{ fontWeight: 600 }}>{typeLabel}</span>
                  {r.blockName ? (
                    <span style={{ color: PALETTE.muted }}> — {r.blockName}</span>
                  ) : null}
                  {summary ? (
                    <div style={{ color: PALETTE.muted, marginLeft: 0 }}>
                      {summary}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ol>
        )}
      </div>

      <p
        style={{
          fontSize: 11,
          color: PALETTE.muted,
          marginTop: 12,
          marginBottom: 0,
          paddingTop: 8,
          borderTop: `1px solid ${PALETTE.border}`,
        }}
      >
        Live block list. Full visual preview will be available once the public
        frontend is built (Phase 7).
      </p>
    </div>
  )
}

export default PageOutline
