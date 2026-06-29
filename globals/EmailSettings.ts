import type {
  GlobalBeforeChangeHook,
  GlobalConfig,
} from 'payload'

import { superAdminOnly } from '../access'
import { globalRevalidateLayout } from '../lib/audit-hooks'
import { EMAIL_PRESETS } from '../lib/email-presets'
import { validateRequiredEmail } from './_validators'

const validateOptionalEmail = (
  value: string | string[] | null | undefined,
): true | string => {
  if (!value) return true
  return validateRequiredEmail(value)
}

type EmailSettingsData = Record<string, unknown> & {
  provider?: string
  smtpHost?: string
  smtpPort?: number
  smtpSecure?: boolean
  useSameFromForNotifications?: boolean
}

/**
 * When `provider` changes, fill smtpHost / Port / Secure from the preset
 * UNLESS the admin already typed a value into that field. Never overwrite
 * a non-empty user-typed value.
 */
const applyProviderPreset: GlobalBeforeChangeHook = ({ data, originalDoc }) => {
  if (!data) return data
  const d = data as EmailSettingsData
  const previousProvider = (originalDoc as EmailSettingsData | undefined)?.provider
  if (d.provider && d.provider !== previousProvider) {
    const preset = EMAIL_PRESETS[d.provider]
    if (preset) {
      if (!d.smtpHost || d.smtpHost.length === 0) d.smtpHost = preset.host
      if (d.smtpPort == null || d.smtpPort === 0) d.smtpPort = preset.port
      // Only set the boolean if it wasn't explicitly toggled; we treat `false`
      // as the unset default, so we only fill it when there's no previous doc.
      if (originalDoc === undefined) d.smtpSecure = preset.secure
    }
  }
  return d
}

export const EmailSettings: GlobalConfig = {
  slug: 'email-settings',
  label: 'Email Settings',
  access: {
    read: superAdminOnly,
    update: superAdminOnly,
  },
  admin: {
    description:
      "SMTP configuration for outbound email. Without this, leads still save but no emails are sent. For Gmail use an App Password (https://myaccount.google.com/apppasswords).",
  },
  hooks: {
    beforeChange: [applyProviderPreset],
    // EmailSettings doesn't directly affect rendered HTML, but consistency
    // with other globals (and audit trail) is worth the cheap revalidation.
    afterChange: [globalRevalidateLayout('email-settings')],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'SMTP Settings',
          fields: [
            {
              name: 'provider',
              type: 'select',
              required: true,
              defaultValue: 'gmail',
              options: [
                { label: 'Gmail', value: 'gmail' },
                { label: 'Outlook', value: 'outlook' },
                { label: 'Zoho (India)', value: 'zoho' },
                { label: 'AWS SES', value: 'aws_ses' },
                { label: 'Resend (SMTP)', value: 'resend_smtp' },
                { label: 'Custom', value: 'custom' },
              ],
              admin: {
                description:
                  "Choose your email provider for presets. 'Custom' for any other SMTP server.",
              },
            },
            {
              name: 'smtpHost',
              type: 'text',
              required: true,
              admin: {
                description:
                  'SMTP server hostname e.g. smtp.gmail.com. Auto-filled when provider is selected.',
              },
            },
            {
              name: 'smtpPort',
              type: 'number',
              required: true,
              defaultValue: 587,
              admin: { description: 'Usually 587 (TLS) or 465 (SSL).' },
            },
            {
              name: 'smtpSecure',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Tick for SSL (port 465). Leave unchecked for STARTTLS (port 587).',
              },
            },
            {
              name: 'smtpUsername',
              type: 'text',
              required: true,
              admin: { description: 'Usually your full email address.' },
            },
            {
              name: 'smtpPassword',
              type: 'text',
              required: true,
              admin: {
                description:
                  'For Gmail, use an App Password (not your regular password). https://myaccount.google.com/apppasswords',
              },
            },
            {
              name: 'sendingEnabled',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Turn off to disable all outbound emails (e.g. during testing). Enquiries still save; only emails are suppressed.',
              },
            },
          ],
        },
        {
          label: 'From Addresses',
          fields: [
            {
              name: 'fromAddressAcknowledgement',
              type: 'group',
              label: 'Acknowledgement (sent to enquirer)',
              fields: [
                {
                  name: 'name',
                  type: 'text',
                  defaultValue: 'Satyakii Finadvisors',
                  admin: {
                    description: 'Display name customer sees in their inbox.',
                  },
                },
                {
                  name: 'email',
                  type: 'text',
                  required: true,
                  validate: validateRequiredEmail,
                  admin: {
                    description:
                      'From address on the thank-you email sent to enquirers. Must be a verified address on your SMTP provider.',
                  },
                },
              ],
            },
            {
              name: 'useSameFromForNotifications',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  'Use the same from address for owner notification emails. Uncheck to use a different one.',
              },
            },
            {
              name: 'fromAddressNotifications',
              type: 'group',
              label: 'Notifications (sent to owner)',
              admin: {
                condition: (data) =>
                  (data as EmailSettingsData)?.useSameFromForNotifications ===
                  false,
              },
              fields: [
                {
                  name: 'name',
                  type: 'text',
                  defaultValue: 'Satyakii Notifications',
                },
                {
                  name: 'email',
                  type: 'text',
                  validate: validateOptionalEmail,
                },
              ],
            },
          ],
        },
        {
          label: 'Recipients',
          fields: [
            {
              name: 'ownerNotificationEmail',
              type: 'text',
              required: true,
              validate: validateRequiredEmail,
              admin: {
                description:
                  "Where new enquiry notifications are sent. Typically the owner's inbox.",
              },
            },
            {
              name: 'replyToEmail',
              type: 'text',
              validate: validateOptionalEmail,
              admin: {
                description:
                  'When a customer hits Reply on the acknowledgement email, replies go here. Defaults to owner notification email if empty.',
              },
            },
          ],
        },
        {
          label: 'Email Content',
          description:
            'Templates use {{productName}}, {{leadName}}, {{responseTimelineDays}} placeholders.',
          fields: [
            {
              name: 'acknowledgementSubject',
              type: 'text',
              defaultValue:
                'Thank you for your enquiry about {{productName}}',
              admin: {
                description:
                  'Subject for the acknowledgement email. Use {{productName}} placeholder.',
              },
            },
            {
              name: 'acknowledgementOpeningLine',
              type: 'textarea',
              defaultValue:
                'Thank you for your enquiry. Our team will contact you within {{responseTimelineDays}} working days.',
              admin: {
                description:
                  'Use {{productName}}, {{leadName}}, {{responseTimelineDays}} placeholders.',
              },
            },
            {
              name: 'notificationSubject',
              type: 'text',
              defaultValue: 'New enquiry: {{productName}} — {{leadName}}',
              admin: {
                description: 'Subject for the owner notification email.',
              },
            },
          ],
        },
        {
          label: 'Test',
          description:
            'A "Send Test Email" admin button is planned for a future phase. For now, save changes and submit a real enquiry to verify delivery end-to-end.',
          fields: [
            {
              name: 'testRecipientEmail',
              type: 'text',
              validate: validateOptionalEmail,
              admin: {
                description:
                  'Email address that will receive test emails once the in-admin test-send button ships.',
              },
            },
          ],
        },
      ],
    },
  ],
}

export default EmailSettings
