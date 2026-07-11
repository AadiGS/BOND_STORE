'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { trackEvent } from '@/lib/analytics'

import { TurnstileWidget } from './TurnstileWidget'

const AMOUNT_OPTIONS = [
  { value: 'under_1l', label: 'Under ₹1 Lakh' },
  { value: '1l_5l', label: '₹1L – ₹5L' },
  { value: '5l_10l', label: '₹5L – ₹10L' },
  { value: '10l_25l', label: '₹10L – ₹25L' },
  { value: '25l_1cr', label: '₹25L – ₹1 Crore' },
  { value: 'above_1cr', label: 'Above ₹1 Crore' },
]
const HORIZON_OPTIONS = [
  { value: '', label: '— Select —' },
  { value: 'under_1y', label: 'Under 1 year' },
  { value: '1_3y', label: '1 – 3 years' },
  { value: '3_5y', label: '3 – 5 years' },
  { value: '5_10y', label: '5 – 10 years' },
  { value: 'above_10y', label: 'Above 10 years' },
  { value: 'not_sure', label: 'Not sure' },
]

export type ConsentLabels = {
  ageConfirmation: string
  contactConsent: string
  marketingConsent: string
  whatsappConsent: string
}

export type EnquiryFormProps = {
  defaultProductType?: 'bond' | 'mf' | 'other' | 'general'
  defaultProductSlug?: string
  defaultProductDisplayName?: string
  isInModal?: boolean
  consentLabels: ConsentLabels
  /** Called when the user clicks Continue on the success screen.
   *  Modal contexts pass this so the dialog can close before navigating. */
  onContinue?: () => void
}

type ServerError = { field: string; message: string }

const PRODUCT_TYPE_API: Record<string, string> = {
  bond: 'bond',
  mf: 'mutual_fund',
  other: 'other_product',
  general: 'general',
}

export function EnquiryForm({
  defaultProductType = 'general',
  defaultProductSlug,
  defaultProductDisplayName,
  isInModal,
  consentLabels,
  onContinue,
}: EnquiryFormProps) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [pinCode, setPinCode] = useState('')
  const [investmentAmountRange, setAmount] = useState('1l_5l')
  const [investmentHorizon, setHorizon] = useState('')
  const [message, setMessage] = useState('')
  const [ageConfirmed, setAge] = useState(false)
  const [contactConsent, setContact] = useState(false)
  const [marketingConsent, setMarketing] = useState(false)
  const [whatsappConsent, setWhatsapp] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  // Honeypot — must stay empty on every legitimate submission. Visually hidden
  // (off-screen, tabindex -1, aria-hidden) so screen readers and keyboard users
  // never trip it; only automated form-fillers do.
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<ServerError[]>([])
  const [success, setSuccess] = useState<{ leadId: string | number } | null>(
    null,
  )

  const turnstileKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

  // Capture URL context once mounted.
  const [sourcePageUrl, setSourcePageUrl] = useState<string | undefined>()
  const [referrerUrl, setReferrerUrl] = useState<string | undefined>()
  const [utm, setUtm] = useState<Record<string, string | undefined>>({})
  useEffect(() => {
    if (typeof window === 'undefined') return
    setSourcePageUrl(window.location.href)
    setReferrerUrl(document.referrer || undefined)
    const sp = new URL(window.location.href).searchParams
    setUtm({
      utmSource: sp.get('utm_source') ?? undefined,
      utmMedium: sp.get('utm_medium') ?? undefined,
      utmCampaign: sp.get('utm_campaign') ?? undefined,
      utmTerm: sp.get('utm_term') ?? undefined,
      utmContent: sp.get('utm_content') ?? undefined,
    })
  }, [])

  const fieldError = (field: string) =>
    errors.find((e) => e.field === field)?.message

  // Fires once per mount, on the first field the visitor touches. Combined
  // with the enquire_click event on the CTA that opened this form, this lets
  // GA4 report the "clicked Enquire but never started filling it in" and
  // "started filling it in but never submitted" drop-off stages.
  const formStarted = useRef(false)
  const trackFormStart = () => {
    if (formStarted.current) return
    formStarted.current = true
    trackEvent('form_start', {
      product_type: defaultProductType,
      product_slug: defaultProductSlug ?? null,
    })
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors([])
    if (turnstileKey && !turnstileToken) {
      setErrors([
        { field: 'turnstileToken', message: 'Please complete the captcha.' },
      ])
      trackEvent('form_submit_error', {
        product_type: defaultProductType,
        reason: 'captcha_missing',
      })
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/lead-submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim(),
          pinCode: pinCode.trim() || undefined,
          investmentAmountRange,
          investmentHorizon: investmentHorizon || undefined,
          message: message.trim() || undefined,
          sourceProductType: PRODUCT_TYPE_API[defaultProductType],
          sourceProductSlug: defaultProductSlug,
          sourcePageUrl,
          referrerUrl,
          ...utm,
          consentContactGiven: contactConsent,
          consentMarketingGiven: marketingConsent,
          consentWhatsappGiven: whatsappConsent,
          ageConfirmed,
          turnstileToken: turnstileToken ?? undefined,
          websiteUrl, // honeypot — server silently discards if non-empty
        }),
      })
      const json = (await res.json()) as
        | { ok: true; leadId: string | number }
        | { ok: false; errors: ServerError[] }
      if (!('ok' in json) || !json.ok) {
        setErrors('errors' in json && Array.isArray(json.errors) ? json.errors : [
          { field: '_root', message: 'Submission failed. Please try again.' },
        ])
        trackEvent('form_submit_error', {
          product_type: defaultProductType,
          reason: 'validation',
        })
        return
      }
      setSuccess({ leadId: json.leadId })
      trackEvent('generate_lead', {
        product_type: defaultProductType,
        product_slug: defaultProductSlug ?? null,
      })
    } catch {
      setErrors([{ field: '_root', message: 'Network error. Please try again.' }])
      trackEvent('form_submit_error', {
        product_type: defaultProductType,
        reason: 'network',
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    const continueHref = `/thank-you?leadId=${success.leadId}`
    const handleContinue = () => {
      if (onContinue) onContinue()
      router.push(continueHref)
    }
    return (
      <div className="rounded-[var(--radius)] border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6" />
          <div>
            <h3 className="text-lg font-semibold">Thank you for your enquiry.</h3>
            <p className="mt-1 text-sm">
              Our team will contact you within our standard response window.
              We&apos;ve also emailed you an acknowledgement.
            </p>
            <div className="mt-4">
              <Button type="button" onClick={handleContinue}>
                Continue
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const rootError = fieldError('_root')

  return (
    <form
      onSubmit={onSubmit}
      onFocusCapture={trackFormStart}
      className="space-y-4"
      noValidate
    >
      {/* Honeypot — visually hidden, off-screen, untabbable. Bots fill, humans don't. */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-10000px',
          top: 'auto',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
        }}
      >
        <label htmlFor="hp-websiteUrl">
          Website URL (leave blank)
          <input
            id="hp-websiteUrl"
            type="text"
            name="websiteUrl"
            tabIndex={-1}
            autoComplete="off"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
          />
        </label>
      </div>
      {defaultProductDisplayName ? (
        <div className="rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-3 text-xs text-muted">
          Enquiring about{' '}
          <strong className="text-foreground">{defaultProductDisplayName}</strong>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name *" error={fieldError('name')}>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Email *" error={fieldError('email')}>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Phone (10-digit) *" error={fieldError('phone')}>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input"
            inputMode="tel"
          />
        </Field>
        <Field label="City *" error={fieldError('city')}>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Pincode" error={fieldError('pinCode')}>
          <input
            type="text"
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value)}
            className="input"
            inputMode="numeric"
            maxLength={6}
          />
        </Field>
        <Field label="Investment amount *" error={fieldError('investmentAmountRange')}>
          <select
            required
            value={investmentAmountRange}
            onChange={(e) => setAmount(e.target.value)}
            className="input"
          >
            {AMOUNT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Investment horizon" error={fieldError('investmentHorizon')}>
          <select
            value={investmentHorizon}
            onChange={(e) => setHorizon(e.target.value)}
            className="input"
          >
            {HORIZON_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        label={`Message (optional, ${1000 - message.length} chars left)`}
        error={fieldError('message')}
      >
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
          rows={3}
          className="input"
        />
      </Field>

      {/* Unbundled consents — none pre-ticked */}
      <fieldset className="space-y-3 border-t border-border pt-4">
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted">
          Consent
        </legend>
        <Check
          required
          checked={ageConfirmed}
          onChange={setAge}
          label={consentLabels.ageConfirmation}
        />
        <Check
          required
          checked={contactConsent}
          onChange={setContact}
          label={consentLabels.contactConsent}
        />
        <Check
          checked={marketingConsent}
          onChange={setMarketing}
          label={consentLabels.marketingConsent}
        />
        <Check
          checked={whatsappConsent}
          onChange={setWhatsapp}
          label={consentLabels.whatsappConsent}
        />
      </fieldset>

      {turnstileKey ? (
        <div>
          <TurnstileWidget sitekey={turnstileKey} onToken={setTurnstileToken} />
          {fieldError('turnstileToken') ? (
            <p className="mt-1 text-xs text-red-600">
              {fieldError('turnstileToken')}
            </p>
          ) : null}
        </div>
      ) : null}

      {rootError ? (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {rootError}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit Enquiry'}
        </Button>
        <Link
          href="/privacy-policy"
          className="text-xs text-muted underline-offset-2 hover:text-primary hover:underline"
          target={isInModal ? '_blank' : undefined}
        >
          How we handle your data — Privacy Policy
        </Link>
      </div>

      <style jsx>{`
        :global(.input) {
          width: 100%;
          border: 1px solid var(--theme-border);
          border-radius: var(--radius);
          background: var(--theme-bg);
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
        }
        :global(.input:focus) {
          outline: none;
          border-color: var(--theme-primary);
        }
      `}</style>
    </form>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 inline-block font-medium text-foreground">
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error}</span>
      ) : null}
    </label>
  )
}

function Check({
  label,
  checked,
  onChange,
  required,
}: {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
  required?: boolean
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        required={required}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-border accent-primary"
      />
      <span className={required ? 'text-foreground' : 'text-muted'}>
        {label}
        {required ? <span className="ml-0.5 text-red-500">*</span> : null}
      </span>
    </label>
  )
}
