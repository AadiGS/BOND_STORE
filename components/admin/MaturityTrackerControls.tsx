'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

type Props = {
  months: number
  sort: string
}

const SORT_OPTIONS = [
  { value: 'maturity_asc', label: 'Nearest maturity first' },
  { value: 'maturity_desc', label: 'Farthest maturity first' },
  { value: 'invested_desc', label: 'Invested value: High → Low' },
  { value: 'invested_asc', label: 'Invested value: Low → High' },
]

export default function MaturityTrackerControls({ months, sort }: Props) {
  const router = useRouter()
  const sp = useSearchParams()
  const [localMonths, setLocalMonths] = useState(months)

  useEffect(() => {
    if (localMonths === months) return
    const t = setTimeout(() => {
      const next = new URLSearchParams(sp.toString())
      next.set('months', String(localMonths))
      router.replace(`?${next.toString()}`)
    }, 250)
    return () => clearTimeout(t)
  }, [localMonths, months, sp, router])

  const onSortChange = (v: string) => {
    const next = new URLSearchParams(sp.toString())
    next.set('sort', v)
    router.replace(`?${next.toString()}`)
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: 16,
        background: '#f5f6fa',
        border: '1px solid #e2e4ea',
        borderRadius: 10,
        padding: 16,
        alignItems: 'center',
      }}
    >
      <div>
        <label
          htmlFor="mtr-months"
          style={{
            display: 'block',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 1,
            color: '#666',
            marginBottom: 6,
          }}
        >
          Maturity window:{' '}
          <span style={{ color: '#0e2a5c' }}>
            {localMonths} month{localMonths === 1 ? '' : 's'}
          </span>
        </label>
        <input
          id="mtr-months"
          type="range"
          min={1}
          max={12}
          step={1}
          value={localMonths}
          onChange={(e) => setLocalMonths(Number(e.target.value))}
          style={{ width: '100%' }}
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10,
            color: '#888',
            marginTop: 2,
          }}
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="mtr-sort"
          style={{
            display: 'block',
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 1,
            color: '#666',
            marginBottom: 6,
          }}
        >
          Sort
        </label>
        <select
          id="mtr-sort"
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 10px',
            border: '1px solid #ccd',
            borderRadius: 6,
            fontSize: 13,
            background: '#fff',
            // Explicit dark text: the admin dark theme otherwise inherits a
            // light color onto the options, giving white-on-white.
            color: '#0e2a5c',
          }}
        >
          {SORT_OPTIONS.map((o) => (
            <option
              key={o.value}
              value={o.value}
              style={{ background: '#fff', color: '#0e2a5c' }}
            >
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
