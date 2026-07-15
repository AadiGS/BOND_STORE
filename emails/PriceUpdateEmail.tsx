import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

export type PriceUpdateRow = {
  displayName: string
  isin: string
  previousPrice: number | null
  newPrice: number
  absDiff: number | null
  pctDiff: number | null
  targetYtm: number | null
}

export type SkippedRow = {
  displayName: string
  isin: string
  reason: string
}

type Props = {
  rows: PriceUpdateRow[]
  skippedRows: SkippedRow[]
  timeRefreshedCount: number
  unchangedCount: number
  forDate: string
  siteUrl: string
}

const inr = (n: number | null | undefined) =>
  n == null
    ? '—'
    : `₹${n.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`

const signed = (n: number | null, suffix = '') =>
  n == null ? '—' : `${n >= 0 ? '+' : ''}${n.toFixed(2)}${suffix}`

const th: React.CSSProperties = {
  textAlign: 'left',
  padding: '6px 8px',
  fontSize: 11,
  color: '#64748B',
  textTransform: 'uppercase',
  borderBottom: '1px solid #E2E8F0',
}
const td: React.CSSProperties = {
  padding: '6px 8px',
  fontSize: 13,
  color: '#334155',
  borderBottom: '1px solid #F1F5F9',
}
const num: React.CSSProperties = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }

export function PriceUpdateEmail({
  rows,
  skippedRows,
  timeRefreshedCount,
  unchangedCount,
  forDate,
  siteUrl,
}: Props) {
  const previewText = `Bond prices updated for ${forDate} — ${rows.length} changed, ${unchangedCount} unchanged, ${skippedRows.length} skipped`
  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={{ background: '#F8FAFC', fontFamily: 'sans-serif' }}>
        <Container
          style={{
            background: '#FFFFFF',
            padding: 24,
            borderRadius: 8,
            margin: '24px auto',
            maxWidth: 720,
          }}
        >
          <Heading style={{ fontSize: 20, color: '#1A2B6D', margin: 0 }}>
            Daily bond price update
          </Heading>
          <Text style={{ color: '#475569', marginTop: 4 }}>
            Prices for <strong>{forDate}</strong> have been updated automatically
            from each bond&apos;s Target YTM. This is an informational summary —
            no action is required. To change a price, adjust the bond&apos;s
            Target YTM in the admin panel.
          </Text>

          <Heading
            as="h3"
            style={{ fontSize: 13, color: '#64748B', marginTop: 20, textTransform: 'uppercase' }}
          >
            Updated ({rows.length})
          </Heading>
          {rows.length === 0 ? (
            <Text style={{ color: '#475569', fontSize: 13 }}>
              No meaningful price changes today.
            </Text>
          ) : (
          <Section style={{ marginTop: 8 }}>
            <table
              style={{ width: '100%', borderCollapse: 'collapse' }}
              cellPadding={0}
              cellSpacing={0}
            >
              <thead>
                <tr>
                  <th style={th}>Bond</th>
                  <th style={{ ...th, textAlign: 'right' }}>Previous</th>
                  <th style={{ ...th, textAlign: 'right' }}>New</th>
                  <th style={{ ...th, textAlign: 'right' }}>Δ</th>
                  <th style={{ ...th, textAlign: 'right' }}>Δ %</th>
                  <th style={{ ...th, textAlign: 'right' }}>Target YTM</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.isin}>
                    <td style={td}>
                      <strong style={{ color: '#0F172A' }}>{r.displayName}</strong>
                      <br />
                      <span style={{ fontSize: 11, color: '#94A3B8' }}>{r.isin}</span>
                    </td>
                    <td style={num}>{inr(r.previousPrice)}</td>
                    <td style={num}>{inr(r.newPrice)}</td>
                    <td
                      style={{
                        ...num,
                        color:
                          r.absDiff == null
                            ? '#334155'
                            : r.absDiff >= 0
                              ? '#15803D'
                              : '#B91C1C',
                      }}
                    >
                      {signed(r.absDiff)}
                    </td>
                    <td
                      style={{
                        ...num,
                        color:
                          r.pctDiff == null
                            ? '#334155'
                            : r.pctDiff >= 0
                              ? '#15803D'
                              : '#B91C1C',
                      }}
                    >
                      {signed(r.pctDiff, '%')}
                    </td>
                    <td style={num}>
                      {r.targetYtm == null ? '—' : `${r.targetYtm.toFixed(2)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
          )}

          {timeRefreshedCount > 0 ? (
            <Text style={{ fontSize: 13, color: '#475569', marginTop: 16 }}>
              <strong>{timeRefreshedCount}</strong> bond
              {timeRefreshedCount === 1 ? '' : 's'} — price unchanged; only
              time-based fields (accrued interest, coupon countdown) refreshed.
            </Text>
          ) : null}

          {unchangedCount > 0 ? (
            <Text style={{ fontSize: 13, color: '#475569', marginTop: 8 }}>
              <strong>{unchangedCount}</strong> bond
              {unchangedCount === 1 ? '' : 's'} fully unchanged — no database
              write performed.
            </Text>
          ) : null}

          {skippedRows.length > 0 ? (
            <Section style={{ marginTop: 16 }}>
              <Heading
                as="h3"
                style={{ fontSize: 13, color: '#64748B', margin: 0, textTransform: 'uppercase' }}
              >
                Skipped ({skippedRows.length})
              </Heading>
              <table
                style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}
                cellPadding={0}
                cellSpacing={0}
              >
                <thead>
                  <tr>
                    <th style={th}>Bond</th>
                    <th style={th}>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {skippedRows.map((s) => (
                    <tr key={s.isin}>
                      <td style={td}>
                        <strong style={{ color: '#0F172A' }}>{s.displayName}</strong>
                        <br />
                        <span style={{ fontSize: 11, color: '#94A3B8' }}>{s.isin}</span>
                      </td>
                      <td style={td}>{s.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
          ) : null}

          <Hr style={{ margin: '24px 0' }} />
          <Text style={{ fontSize: 11, color: '#94A3B8' }}>
            Sent automatically by the Satyakii price-refresh job.
            {siteUrl ? ` ${siteUrl}/admin/collections/bonds` : ''}
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default PriceUpdateEmail
