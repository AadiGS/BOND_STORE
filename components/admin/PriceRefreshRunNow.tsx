'use client'

import React, { useState } from 'react'

type Summary = {
  ok?: boolean
  forDate?: string
  updated?: number
  timeRefreshed?: number
  unchanged?: number
  skipped?: number
  errors?: number
  emailSent?: boolean
  error?: string
}

export const PriceRefreshRunNow: React.FC = () => {
  const [state, setState] = useState<'idle' | 'running' | 'done' | 'error'>(
    'idle',
  )
  const [msg, setMsg] = useState<string>('')

  const run = async () => {
    setState('running')
    setMsg('')
    try {
      const res = await fetch('/api/admin/price-refresh/run', {
        method: 'POST',
        credentials: 'include',
      })
      const data = (await res.json()) as Summary
      if (res.ok && data.ok) {
        setState('done')
        setMsg(
          `For ${data.forDate}: ${data.updated} updated, ${data.timeRefreshed} time-refreshed, ${data.unchanged} unchanged, ${data.skipped} skipped, ${data.errors} errors${
            data.emailSent ? ' · summary emailed' : ''
          }.`,
        )
      } else {
        setState('error')
        setMsg(data.error ? `Failed: ${data.error}` : 'Run failed.')
      }
    } catch {
      setState('error')
      setMsg('Request failed — check your connection and try again.')
    }
  }

  return (
    <div
      style={{
        border: '1px solid var(--theme-elevation-200)',
        borderRadius: 4,
        padding: 16,
        margin: '16px 0',
        background: 'var(--theme-elevation-50)',
      }}
    >
      <h4 style={{ margin: 0, marginBottom: 8 }}>Run now</h4>
      <button
        type="button"
        onClick={run}
        disabled={state === 'running'}
        style={{
          background:
            state === 'running'
              ? 'var(--theme-elevation-300)'
              : 'var(--theme-success-500, #1A2B6D)',
          color: '#fff',
          border: 'none',
          borderRadius: 4,
          padding: '8px 16px',
          fontSize: 14,
          fontWeight: 600,
          cursor: state === 'running' ? 'default' : 'pointer',
        }}
      >
        {state === 'running' ? 'Running…' : 'Run price refresh now'}
      </button>
      {msg ? (
        <p
          style={{
            marginTop: 12,
            marginBottom: 0,
            fontSize: 13,
            color:
              state === 'error'
                ? 'var(--theme-error-500)'
                : 'var(--theme-elevation-800)',
          }}
        >
          {msg}
        </p>
      ) : null}
      <p
        style={{
          fontSize: 12,
          color: 'var(--theme-elevation-500)',
          marginTop: 12,
          marginBottom: 0,
        }}
      >
        Runs immediately, pricing for the next trading day (same as the scheduled
        run). Reload the page afterwards to see the updated “Last run” fields.
      </p>
    </div>
  )
}

export default PriceRefreshRunNow
