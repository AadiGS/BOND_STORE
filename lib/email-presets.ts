/**
 * SMTP provider presets. EmailSettings.beforeChange auto-fills smtpHost /
 * smtpPort / smtpSecure when the provider changes AND the matching field is
 * currently empty (so admin overrides are never clobbered).
 */

export type ProviderPreset = {
  host: string
  port: number
  /** true → SSL on port 465; false → STARTTLS on 587 */
  secure: boolean
}

export const EMAIL_PRESETS: Record<string, ProviderPreset> = {
  gmail: { host: 'smtp.gmail.com', port: 587, secure: false },
  outlook: { host: 'smtp-mail.outlook.com', port: 587, secure: false },
  zoho: { host: 'smtp.zoho.in', port: 587, secure: false },
  // AWS SES host is region-specific; admin fills it.
  aws_ses: { host: '', port: 587, secure: false },
  resend_smtp: { host: 'smtp.resend.com', port: 587, secure: false },
  // 'custom' has no preset; admin types everything.
}
