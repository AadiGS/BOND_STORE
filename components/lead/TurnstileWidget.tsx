'use client'

import Script from 'next/script'
import { useEffect, useId, useRef } from 'react'

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement | string,
        opts: { sitekey: string; callback: (token: string) => void; theme?: string },
      ) => string
      reset: (widgetId?: string) => void
    }
  }
}

type Props = {
  sitekey: string
  onToken: (token: string) => void
}

export function TurnstileWidget({ sitekey, onToken }: Props) {
  const id = useId()
  const ref = useRef<HTMLDivElement | null>(null)
  const widgetIdRef = useRef<string | null>(null)
  const cbRef = useRef(onToken)
  cbRef.current = onToken

  useEffect(() => {
    if (!ref.current) return
    const tryRender = () => {
      if (!window.turnstile || !ref.current || widgetIdRef.current) return
      try {
        widgetIdRef.current = window.turnstile.render(ref.current, {
          sitekey,
          callback: (token: string) => cbRef.current(token),
          theme: 'light',
        })
      } catch {
        // ignore
      }
    }
    tryRender()
    const interval = window.setInterval(tryRender, 250)
    return () => window.clearInterval(interval)
  }, [sitekey])

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
      />
      <div id={`turnstile-${id}`} ref={ref} />
    </>
  )
}
