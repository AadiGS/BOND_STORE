import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'

type Cell = {
  columnLabel?: string | null
  cellValue?: string | null
  isHighlight?: boolean | null
}

type Row = {
  rowLabel?: string | null
  values?: Cell[] | null
}

export type ComparisonTableBlockProps = {
  headline?: string | null
  subheadline?: string | null
  rows?: Row[] | null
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

export function ComparisonTableBlock(props: ComparisonTableBlockProps) {
  const rows = (props.rows ?? []).filter((r) => r.rowLabel)
  if (rows.length === 0) return null

  const headerLabels = rows[0]!.values?.map((v) => v.columnLabel ?? '') ?? []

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
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-foreground/[0.04]">
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  Attribute
                </th>
                {headerLabels.map((label, i) => (
                  <th
                    key={i}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  className="border-b border-border last:border-b-0"
                >
                  <th className="px-4 py-3 text-left font-medium text-foreground">
                    {row.rowLabel}
                  </th>
                  {(row.values ?? []).map((v, vi) => (
                    <td
                      key={vi}
                      className={`px-4 py-3 ${
                        v.isHighlight
                          ? 'font-semibold text-primary'
                          : 'text-foreground'
                      }`}
                    >
                      {enforceIndicative(v.cellValue)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Container>
    </Section>
  )
}
