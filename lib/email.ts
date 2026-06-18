import type { ReactElement } from 'react'
import { render } from '@react-email/render'
import nodemailer from 'nodemailer'

import { getPayloadClient } from './payload'
import { logger } from './logger'

export type EmailSettings = Record<string, unknown> & {
  provider?: string
  smtpHost?: string
  smtpPort?: number
  smtpSecure?: boolean
  smtpUsername?: string
  smtpPassword?: string
  sendingEnabled?: boolean
  fromAddressAcknowledgement?: { name?: string; email?: string }
  useSameFromForNotifications?: boolean
  fromAddressNotifications?: { name?: string; email?: string }
  ownerNotificationEmail?: string
  replyToEmail?: string
  acknowledgementSubject?: string
  acknowledgementOpeningLine?: string
  notificationSubject?: string
}

export type SendKind = 'acknowledgement' | 'notification'

type SendArgs = {
  to: string
  subject: string
  react: ReactElement
  replyTo?: string
  /** Determines which "from" address is used from EmailSettings. */
  kind?: SendKind
  /** Optional category tag for log/search. */
  tag?: string
}

const formatFrom = (name: string | undefined, email: string): string =>
  name ? `${name.replace(/[<>"]/g, '')} <${email}>` : email

export const getEmailSettings = async (): Promise<EmailSettings | null> => {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({
      slug: 'email-settings',
    })) as unknown as EmailSettings
  } catch {
    return null
  }
}

/**
 * Send an email through the SMTP transport configured in the EmailSettings
 * global. Signature is preserved from the prior Resend-backed implementation;
 * an optional `kind` parameter selects which from-address to use.
 *
 * Behavior when EmailSettings is not configured:
 *   - sendingEnabled === false       → log + return ok (stub)
 *   - smtpHost / credentials missing → log warning + return ok (stub)
 * Both paths leave the lead saved; only the email is suppressed.
 */
export async function sendEmail({
  to,
  subject,
  react,
  replyTo,
  kind = 'acknowledgement',
  tag,
}: SendArgs): Promise<{ ok: true; id?: string } | { ok: false; error: string }> {
  const settings = await getEmailSettings()

  if (!settings) {
    logger.warn(
      { to, subject, tag },
      'Email not configured (EmailSettings global missing). Skipped.',
    )
    return { ok: true }
  }
  if (settings.sendingEnabled === false) {
    logger.info(
      { to, subject, tag, reason: 'sendingEnabled=false' },
      'Email skipped (sending disabled in EmailSettings).',
    )
    return { ok: true }
  }
  if (
    !settings.smtpHost ||
    !settings.smtpUsername ||
    !settings.smtpPassword
  ) {
    logger.warn(
      { to, subject, tag, reason: 'missing SMTP credentials' },
      'Email not configured (SMTP host / credentials missing). Skipped.',
    )
    return { ok: true }
  }

  // Pick the right from address.
  const ack = settings.fromAddressAcknowledgement ?? {}
  const notif = settings.useSameFromForNotifications
    ? ack
    : (settings.fromAddressNotifications ?? ack)
  const from =
    kind === 'notification'
      ? notif.email
        ? formatFrom(notif.name, notif.email)
        : null
      : ack.email
        ? formatFrom(ack.name, ack.email)
        : null

  if (!from) {
    logger.warn(
      { to, subject, kind },
      'Email not configured (from address missing in EmailSettings). Skipped.',
    )
    return { ok: true }
  }

  // Default Reply-To for acknowledgements to the owner inbox so customer
  // replies land where they're read.
  const effectiveReplyTo =
    replyTo ??
    (kind === 'acknowledgement'
      ? settings.replyToEmail || settings.ownerNotificationEmail
      : undefined)

  let html: string
  try {
    const rendered = await render(react)
    html = typeof rendered === 'string' ? rendered : String(rendered)
  } catch (err) {
    logger.error({ err, to, subject }, 'Failed to render email template.')
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'render failed',
    }
  }

  try {
    const transporter = nodemailer.createTransport({
      host: settings.smtpHost,
      port: settings.smtpPort ?? 587,
      secure: Boolean(settings.smtpSecure),
      auth: {
        user: settings.smtpUsername,
        pass: settings.smtpPassword,
      },
    })
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
      ...(effectiveReplyTo ? { replyTo: effectiveReplyTo } : {}),
    })
    logger.info(
      { to, subject, kind, tag, messageId: info.messageId },
      'Email sent.',
    )
    return { ok: true, id: info.messageId }
  } catch (err) {
    logger.error({ to, subject, kind, err }, 'Email send failed.')
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'send failed',
    }
  }
}

/**
 * Replace {{name}} placeholders in a template string with values from `vars`.
 * Unknown keys are left as-is.
 */
export const interpolate = (
  template: string,
  vars: Record<string, string | number | undefined | null>,
): string =>
  template.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_match, key: string) => {
    const v = vars[key]
    return v === undefined || v === null ? `{{${key}}}` : String(v)
  })
