'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

type LineItem = {
  itemType?: string
  itemName?: string
  quantity?: number
  unitPrice?: number
  commission?: number
  lineTotal?: number
  linkedBond?:
    | {
        id?: string | number
        displayName?: string
        slug?: string
        maturityDate?: string
      }
    | string
    | number
    | null
  bondSnapshot?: {
    displayName?: string
    isin?: string
    maturityDate?: string
  }
  newBondData?: {
    displayName?: string
    issuerName?: string
    isin?: string
    maturityDate?: string
  }
}

type Invoice = {
  id: string | number
  invoiceNumber: string
  invoiceDate: string
  status: string
  subtotal: number
  totalCommission: number
  grandTotal: number
  lineItems: LineItem[]
  pdf?: { id?: string | number; url?: string } | string | number | null
}

const INR = (n: number | undefined): string =>
  '₹' +
  (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })

const fmtDate = (d: string | undefined | null): string => {
  if (!d) return '—'
  const dt = new Date(d)
  return Number.isNaN(dt.getTime())
    ? '—'
    : dt.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
}

export default function CustomerHistory() {
  const { id, collectionSlug } = useDocumentInfo()
  const [invoices, setInvoices] = useState<Invoice[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (collectionSlug !== 'customers' || !id) return
    let cancelled = false
    ;(async () => {
      try {
        const url = `/api/invoices?where[customer][equals]=${encodeURIComponent(
          String(id),
        )}&depth=2&limit=500&sort=-invoiceDate`
        const res = await fetch(url, { credentials: 'include' })
        if (!res.ok) {
          setError(`Failed to load invoices (${res.status})`)
          return
        }
        const json = (await res.json()) as { docs?: Invoice[] }
        if (!cancelled) setInvoices(json.docs ?? [])
      } catch (e) {
        if (!cancelled) setError((e as Error).message)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id, collectionSlug])

  const heldBonds = useMemo(() => {
    if (!invoices) return []
    const map = new Map<
      string,
      {
        name: string
        isin?: string
        maturityDate?: string
        totalQty: number
        totalValue: number
      }
    >()
    for (const inv of invoices) {
      if (inv.status !== 'generated') continue
      for (const li of inv.lineItems ?? []) {
        if (
          li.itemType !== 'existing_bond' &&
          li.itemType !== 'new_bond'
        )
          continue
        const src =
          li.itemType === 'existing_bond'
            ? li.bondSnapshot ?? {}
            : li.newBondData ?? {}
        const name = src.displayName || li.itemName || '—'
        const key = `${name}::${src.isin ?? ''}`
        const prev = map.get(key) ?? {
          name,
          isin: src.isin,
          maturityDate: src.maturityDate,
          totalQty: 0,
          totalValue: 0,
        }
        prev.totalQty += Number(li.quantity) || 0
        prev.totalValue += Number(li.lineTotal) || 0
        map.set(key, prev)
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.totalValue - a.totalValue,
    )
  }, [invoices])

  if (collectionSlug !== 'customers' || !id) return null
  if (error)
    return <p style={{ color: '#b00020', fontSize: 13 }}>{error}</p>
  if (invoices === null)
    return <p style={{ fontSize: 13, color: '#666' }}>Loading…</p>

  const generated = invoices.filter((i) => i.status === 'generated')
  const totalInvested = generated.reduce(
    (s, i) => s + (i.grandTotal || 0),
    0,
  )
  const totalCommission = generated.reduce(
    (s, i) => s + (i.totalCommission || 0),
    0,
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
        }}
      >
        <Card label="Total Invested" value={INR(totalInvested)} />
        <Card label="Total Revenue (Commission)" value={INR(totalCommission)} />
        <Card label="Generated Invoices" value={String(generated.length)} />
        <Card label="Held Bonds" value={String(heldBonds.length)} />
      </div>

      <Section title="Purchase history">
        {invoices.length === 0 ? (
          <Empty>No invoices yet.</Empty>
        ) : (
          <Table
            head={[
              'Invoice #',
              'Date',
              'Items',
              'Grand Total',
              'Commission',
              'Status',
              'PDF',
            ]}
            rows={invoices.map((inv) => [
              <Link
                key="num"
                href={`/admin/collections/invoices/${inv.id}`}
                style={linkStyle}
              >
                {inv.invoiceNumber}
              </Link>,
              fmtDate(inv.invoiceDate),
              String(inv.lineItems?.length ?? 0),
              INR(inv.grandTotal),
              INR(inv.totalCommission),
              <StatusPill key="st" status={inv.status} />,
              inv.pdf &&
              typeof inv.pdf === 'object' &&
              (inv.pdf as { url?: string }).url ? (
                <a
                  key="pdf"
                  href={(inv.pdf as { url: string }).url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={linkStyle}
                >
                  Open
                </a>
              ) : (
                <span key="pdf" style={{ color: '#999' }}>
                  —
                </span>
              ),
            ])}
          />
        )}
      </Section>

      <Section title="Bonds held">
        {heldBonds.length === 0 ? (
          <Empty>No bond positions.</Empty>
        ) : (
          <Table
            head={['Bond', 'ISIN', 'Maturity', 'Total Qty', 'Total Value']}
            rows={heldBonds.map((b) => [
              b.name,
              b.isin ?? '—',
              fmtDate(b.maturityDate),
              String(b.totalQty),
              INR(b.totalValue),
            ])}
          />
        )}
      </Section>
    </div>
  )
}

const linkStyle: React.CSSProperties = {
  color: '#0e2a5c',
  textDecoration: 'underline',
  textUnderlineOffset: 2,
}

const Card = ({ label, value }: { label: string; value: string }) => (
  <div
    style={{
      background: '#f5f6fa',
      borderRadius: 8,
      padding: '14px 16px',
      border: '1px solid #e2e4ea',
    }}
  >
    <p
      style={{
        fontSize: 11,
        color: '#666',
        textTransform: 'uppercase',
        letterSpacing: 1,
        margin: 0,
      }}
    >
      {label}
    </p>
    <p
      style={{
        margin: '4px 0 0',
        fontSize: 20,
        fontWeight: 700,
        color: '#0e2a5c',
      }}
    >
      {value}
    </p>
  </div>
)

const Section = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <div>
    <h3
      style={{
        fontSize: 13,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: 1,
        color: '#666',
        marginBottom: 8,
      }}
    >
      {title}
    </h3>
    {children}
  </div>
)

const Empty = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      border: '1px dashed #ccd',
      padding: 16,
      borderRadius: 8,
      fontSize: 13,
      color: '#888',
      textAlign: 'center',
    }}
  >
    {children}
  </div>
)

const Table = ({
  head,
  rows,
}: {
  head: string[]
  rows: Array<Array<React.ReactNode>>
}) => (
  <div
    style={{
      overflowX: 'auto',
      border: '1px solid #e2e4ea',
      borderRadius: 8,
    }}
  >
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 13,
      }}
    >
      <thead style={{ background: '#fafbfd' }}>
        <tr>
          {head.map((h) => (
            <th
              key={h}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                fontWeight: 600,
                color: '#555',
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: 0.6,
                borderBottom: '1px solid #e2e4ea',
              }}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} style={{ borderBottom: '1px solid #f0f1f5' }}>
            {r.map((c, j) => (
              <td
                key={j}
                style={{ padding: '10px 12px', verticalAlign: 'middle' }}
              >
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const StatusPill = ({ status }: { status: string }) => {
  const colour: Record<string, { bg: string; fg: string }> = {
    generated: { bg: '#e3f5e6', fg: '#0a7a3b' },
    draft: { bg: '#fff3d6', fg: '#8a5a00' },
    cancelled: { bg: '#fde4e4', fg: '#a01818' },
  }
  const c = colour[status] ?? { bg: '#eee', fg: '#444' }
  return (
    <span
      style={{
        background: c.bg,
        color: c.fg,
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'capitalize',
      }}
    >
      {status}
    </span>
  )
}
