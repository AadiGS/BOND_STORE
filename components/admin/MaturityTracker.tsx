import {
  queryMaturityTracker,
  type MaturityFilters,
} from '@/lib/maturity-query'
import { getPayloadClient } from '@/lib/payload'

import MaturityTrackerControls from './MaturityTrackerControls'

type Props = {
  searchParams?: {
    months?: string
    sort?: string
  }
}

const SORT_OPTIONS: Array<MaturityFilters['sort']> = [
  'maturity_asc',
  'maturity_desc',
  'invested_desc',
  'invested_asc',
]

const parseFilters = (sp?: Props['searchParams']): MaturityFilters => {
  const m = Number(sp?.months)
  const months =
    Number.isFinite(m) && m >= 1 && m <= 12 ? Math.round(m) : 6
  const s = sp?.sort as MaturityFilters['sort'] | undefined
  const sort = s && SORT_OPTIONS.includes(s) ? s : 'maturity_asc'
  return { months, sort }
}

const INR = (n: number) =>
  '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 })

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

export default async function MaturityTracker({ searchParams }: Props) {
  const filters = parseFilters(searchParams)
  const payload = await getPayloadClient()
  const rows = await queryMaturityTracker(filters, payload)

  return (
    <div
      style={{
        padding: '24px 32px',
        background: 'var(--theme-bg)',
        color: 'var(--theme-elevation-800)',
        minHeight: '100vh',
      }}
    >
      <header style={{ marginBottom: 16 }}>
        <p
          style={{
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: 1.5,
            color: 'var(--theme-success-500)',
            margin: 0,
            fontWeight: 700,
          }}
        >
          CRM · Retention
        </p>
        <h1
          style={{
            fontSize: 26,
            margin: '4px 0 6px',
            color: 'var(--theme-elevation-1000)',
          }}
        >
          Bond Maturity Tracker
        </h1>
        <p
          style={{
            fontSize: 13,
            color: 'var(--theme-elevation-500)',
            margin: 0,
          }}
        >
          Bonds reaching maturity inside the chosen window, with customers
          holding paper in each. Use this to plan renewal conversations
          before payouts hit.
        </p>
      </header>

      <MaturityTrackerControls months={filters.months} sort={filters.sort} />

      <div
        style={{
          marginTop: 16,
          fontSize: 13,
          color: 'var(--theme-elevation-500)',
        }}
      >
        Showing <strong>{rows.length}</strong> bond
        {rows.length === 1 ? '' : 's'} maturing in the next{' '}
        <strong>{filters.months}</strong> month
        {filters.months === 1 ? '' : 's'}.
      </div>

      {rows.length === 0 ? (
        <div
          style={{
            marginTop: 16,
            padding: 24,
            textAlign: 'center',
            border: '1px dashed var(--theme-elevation-150)',
            borderRadius: 8,
            color: 'var(--theme-elevation-450)',
            background: 'var(--theme-elevation-50)',
          }}
        >
          No bonds mature in this window. All current bonds mature further out —
          widen the window above, or check back as maturities approach.
        </div>
      ) : (
        <div
          style={{
            marginTop: 16,
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: 10,
            overflow: 'hidden',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 13,
            }}
          >
            <thead style={{ background: 'var(--theme-elevation-50)' }}>
              <tr>
                {[
                  'Bond',
                  'ISIN',
                  'Maturity',
                  'Days left',
                  'Coupon',
                  '# Customers',
                  'Units held',
                  'Invested value',
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      fontWeight: 600,
                      color: 'var(--theme-elevation-600)',
                      fontSize: 11,
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                      borderBottom: '1px solid var(--theme-elevation-150)',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={String(r.bondId)}>
                  <td style={cellStyle}>
                    <a
                      href={`/admin/collections/bonds/${r.bondId}`}
                      style={{
                        color: 'var(--theme-text)',
                        fontWeight: 600,
                        textDecoration: 'underline',
                      }}
                    >
                      {r.displayName}
                    </a>
                    {r.holders.length > 0 ? (
                      <details style={{ marginTop: 4 }}>
                        <summary
                          style={{
                            cursor: 'pointer',
                            fontSize: 11,
                            color: 'var(--theme-elevation-500)',
                          }}
                        >
                          {r.holders.length} holder
                          {r.holders.length === 1 ? '' : 's'}
                        </summary>
                        <ul
                          style={{
                            margin: '6px 0 0 14px',
                            padding: 0,
                            fontSize: 12,
                            color: 'var(--theme-elevation-600)',
                          }}
                        >
                          {r.holders.map((h) => (
                            <li key={String(h.customerId)}>
                              <a
                                href={`/admin/collections/customers/${h.customerId}`}
                                style={{ color: 'var(--theme-text)' }}
                              >
                                {h.customerName}
                              </a>{' '}
                              · {h.units} units · {INR(h.value)}
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : null}
                  </td>
                  <td style={cellStyle}>{r.isin ?? '—'}</td>
                  <td style={cellStyle}>{fmtDate(r.maturityDate)}</td>
                  <td style={cellStyle}>
                    <DaysPill days={r.daysToMaturity} />
                  </td>
                  <td style={cellStyle}>
                    {r.couponRate != null ? `${r.couponRate}%` : '—'}
                  </td>
                  <td style={cellStyle}>{r.customerCount}</td>
                  <td style={cellStyle}>{r.totalUnitsHeld}</td>
                  <td style={{ ...cellStyle, fontWeight: 700 }}>
                    {INR(r.totalValueHeld)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const cellStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderBottom: '1px solid var(--theme-elevation-100)',
  verticalAlign: 'top',
  color: 'var(--theme-elevation-800)',
}

const DaysPill = ({ days }: { days: number }) => {
  // Fixed pastel badges — self-contained, so they read fine on both the
  // light and dark admin themes (the pill provides its own background).
  const tone =
    days <= 30
      ? { bg: '#fde4e4', fg: '#a01818' }
      : days <= 90
        ? { bg: '#fff3d6', fg: '#8a5a00' }
        : { bg: '#e3f5e6', fg: '#0a7a3b' }
  return (
    <span
      style={{
        background: tone.bg,
        color: tone.fg,
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 700,
      }}
    >
      {days}d
    </span>
  )
}
