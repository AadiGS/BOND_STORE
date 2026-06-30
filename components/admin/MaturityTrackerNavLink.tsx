'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function MaturityTrackerNavLink() {
  const pathname = usePathname()
  const href = '/admin/maturity-tracker'
  const isActive = pathname?.startsWith(href)

  return (
    <div
      style={{
        margin: '0 0 8px',
        paddingBottom: 12,
        borderBottom: '1px solid var(--theme-elevation-100, #e2e4ea)',
      }}
    >
      <p
        style={{
          margin: '0 0 6px',
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 1,
          color: 'var(--theme-elevation-500, #888)',
        }}
      >
        Retention
      </p>
      <Link
        href={href}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 10px',
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 500,
          textDecoration: 'none',
          color: isActive
            ? 'var(--theme-success-500, #0e2a5c)'
            : 'var(--theme-text, #0e2a5c)',
          background: isActive
            ? 'var(--theme-elevation-100, #eef0f6)'
            : 'transparent',
          transition: 'background 120ms ease',
        }}
        onMouseEnter={(e) => {
          if (!isActive) {
            e.currentTarget.style.background =
              'var(--theme-elevation-50, #f6f7fa)'
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive) e.currentTarget.style.background = 'transparent'
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
        </svg>
        Maturity Tracker
      </Link>
    </div>
  )
}
