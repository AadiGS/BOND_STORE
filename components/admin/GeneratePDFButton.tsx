'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

type PdfInfo = { url: string; filename: string }

export default function GeneratePDFButton() {
  const { id, collectionSlug } = useDocumentInfo()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [pdf, setPdf] = useState<PdfInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [justGenerated, setJustGenerated] = useState(false)

  // Load any existing PDF on mount so the Download button persists across reloads.
  useEffect(() => {
    if (collectionSlug !== 'invoices' || !id) return
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/invoices/${id}?depth=1`, {
          credentials: 'include',
        })
        if (!res.ok) return
        const json = (await res.json()) as Record<string, unknown>
        // pdfFile is the SecureMedia pointer (post-refactor). pdf is the
        // legacy public-Media pointer that gets cleared by the migration.
        const secure = json.pdfFile as
          | { filename?: string }
          | string
          | number
          | null
          | undefined
        const legacy = json.pdf as
          | { url?: string; filename?: string }
          | string
          | number
          | null
          | undefined
        if (cancelled) return
        if (secure && typeof secure === 'object' && secure.filename) {
          // SecureMedia files are served by the auth-checked route at
          // /api/secure-media/file/<filename> — same-origin cookie auth.
          setPdf({
            url: `/api/secure-media/file/${secure.filename}`,
            filename: secure.filename,
          })
        } else if (legacy && typeof legacy === 'object' && legacy.url) {
          // Pre-migration record — render legacy public URL temporarily so
          // existing invoices remain downloadable until the migration runs.
          setPdf({
            url: legacy.url,
            filename: legacy.filename ?? `invoice-${id}.pdf`,
          })
        }
      } catch {
        /* silent — no existing PDF is fine */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id, collectionSlug])

  if (collectionSlug !== 'invoices' || !id) return null

  const handle = async () => {
    setBusy(true)
    setError(null)
    setJustGenerated(false)
    try {
      const res = await fetch(`/api/admin/invoices/${id}/generate-pdf`, {
        method: 'POST',
        credentials: 'include',
      })
      const json = (await res.json()) as Record<string, unknown>
      if (!res.ok) {
        setError(
          (json.message as string) || (json.error as string) || 'Failed',
        )
        return
      }
      const url = json.url as string | null
      const filename =
        (json.filename as string | undefined) ?? `invoice-${id}.pdf`
      if (url) {
        setPdf({ url, filename })
        setJustGenerated(true)
      }
      router.refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginLeft: 8,
        flexWrap: 'nowrap',
      }}
    >
      <button
        type="button"
        onClick={handle}
        disabled={busy}
        style={{
          background: busy ? '#7a86a3' : '#0e2a5c',
          color: '#fff',
          border: 'none',
          padding: '8px 14px',
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 600,
          cursor: busy ? 'not-allowed' : 'pointer',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        {busy ? 'Generating…' : pdf ? 'Re-generate PDF' : 'Generate PDF'}
      </button>

      {justGenerated && pdf ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 9px',
            borderRadius: 999,
            background: '#e6f6ec',
            color: '#0a7a3b',
            border: '1px solid #b6e3c5',
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: 0.2,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <span aria-hidden>✓</span> PDF ready
        </span>
      ) : null}

      {pdf ? (
        <a
          href={pdf.url}
          target="_blank"
          rel="noopener noreferrer"
          download={pdf.filename}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 6,
            background: '#fff',
            color: '#0e2a5c',
            border: '1.5px solid #0e2a5c',
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'none',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            transition:
              'background 120ms ease, color 120ms ease, border-color 120ms ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#0e2a5c'
            e.currentTarget.style.color = '#fff'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#fff'
            e.currentTarget.style.color = '#0e2a5c'
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download PDF
        </a>
      ) : null}

      {error ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 6,
            background: '#fdecef',
            color: '#b00020',
            border: '1px solid #f5c2c7',
            fontSize: 12,
            fontWeight: 500,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <span aria-hidden>✕</span> {error}
        </span>
      ) : null}
    </div>
  )
}
