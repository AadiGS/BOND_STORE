import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
} from 'payload'

import {
  canEditLeads,
  canReadLeads,
  hiddenUnlessSales,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks('leads', (doc) => (doc?.email as string) || (doc?.name as string))
import { CONSENT_VERSION } from '../lib/consent-version'
import {
  isValidEmail,
  isValidPincode,
  normalizeIndianPhone,
} from '../lib/lead-normalize'
import { logger } from '../lib/logger'

const validateEmailField = (value: unknown): string | true => {
  if (typeof value !== 'string' || !value) return 'Email is required.'
  return isValidEmail(value) ? true : 'Invalid email address.'
}

const validatePhoneField = (value: unknown): string | true => {
  if (typeof value !== 'string' || !value) return 'Phone is required.'
  return normalizeIndianPhone(value) ? true : 'Invalid Indian mobile number.'
}

const validatePincode = (value: unknown): string | true => {
  if (!value) return true
  return typeof value === 'string' && isValidPincode(value)
    ? true
    : 'Pincode must be 6 digits.'
}

const validateMessageLen = (value: unknown): string | true => {
  if (!value || typeof value !== 'string') return true
  if (value.length > 1000) {
    return `Message must be 1000 characters or fewer (currently ${value.length}).`
  }
  return true
}

/* ───────────────────────── hooks ───────────────────────── */

type LeadData = Record<string, unknown> & {
  phone?: string
  submittedAt?: string | Date
  consentVersion?: string
  consentContactGiven?: boolean
  consentContactAt?: string | Date | null
  consentMarketingGiven?: boolean
  consentMarketingAt?: string | Date | null
  consentWhatsappGiven?: boolean
  consentWhatsappAt?: string | Date | null
  ageConfirmed?: boolean
  userIp?: string
  userAgent?: string
  notes?: Array<{
    text?: string
    createdAt?: string | Date | null
    createdBy?: string | number | null
  }>
  sourceProductSnapshot?: unknown
  // Top-level
  email?: string
  name?: string
  city?: string
}

const beforeChangeLead: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (!data) return data
  const d = data as LeadData

  if (operation === 'create') {
    if (typeof d.phone === 'string') {
      const norm = normalizeIndianPhone(d.phone)
      if (norm) d.phone = norm
    }
    if (!d.submittedAt) d.submittedAt = new Date().toISOString()
    if (!d.consentVersion) d.consentVersion = CONSENT_VERSION

    const stamp = (
      given: keyof LeadData,
      at: keyof LeadData,
    ) => {
      if (d[given] === true && !d[at]) {
        ;(d as Record<string, unknown>)[at] = new Date().toISOString()
      }
    }
    stamp('consentContactGiven', 'consentContactAt')
    stamp('consentMarketingGiven', 'consentMarketingAt')
    stamp('consentWhatsappGiven', 'consentWhatsappAt')

    // Capture user IP from req headers if available (server-side only).
    if (!d.userIp && req?.headers) {
      const h = req.headers
      const ip =
        (h.get?.('x-forwarded-for')?.split(',')[0] ?? '').trim() ||
        h.get?.('x-real-ip') ||
        ''
      if (ip) d.userIp = ip
    }
  }

  if (operation === 'update') {
    // Stamp createdAt + createdBy on any new note that lacks them.
    const incoming = Array.isArray(d.notes) ? d.notes : []
    const previous =
      ((originalDoc as { notes?: typeof incoming } | undefined)?.notes ?? [])
    const userId = req?.user
      ? (req.user as { id?: string | number }).id
      : undefined
    for (let i = 0; i < incoming.length; i++) {
      const n = incoming[i]!
      const wasInPrev = i < previous.length
      if (!wasInPrev || !n.createdAt) {
        if (!n.createdAt) n.createdAt = new Date().toISOString()
        if (!n.createdBy && userId !== undefined) n.createdBy = userId
      }
    }
  }

  return d
}

const afterChangeLead: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  if (operation !== 'create') return doc

  // Skip notifications when the seeder explicitly disables them.
  const ctx = (req?.context ?? {}) as { skipLeadNotifications?: boolean }
  if (ctx.skipLeadNotifications) {
    logger.info(
      { leadId: (doc as { id?: string | number }).id },
      'Lead created (notifications skipped via req.context).',
    )
    return doc
  }

  // Lazy-import email infra to avoid loading React Email modules during
  // schema-only imports (admin / typegen).
  try {
    const [{ sendEmail, interpolate, getEmailSettings }, leadNotif, leadAck] =
      await Promise.all([
        import('../lib/email'),
        import('../emails/LeadNotificationEmail'),
        import('../emails/LeadAcknowledgementEmail'),
      ])

    const settings = await getEmailSettings()
    const d = doc as Record<string, unknown> & {
      id?: string | number
      name?: string
      email?: string
      sourceProductType?: string
    }
    const leadId = d.id

    if (!settings) {
      logger.warn(
        { leadId },
        'Lead saved but no EmailSettings global found — no emails sent. Configure /admin/globals/email-settings.',
      )
      return doc
    }
    if (settings.sendingEnabled === false) {
      logger.info(
        { leadId },
        `sendingEnabled is false, no emails sent for lead ${leadId}.`,
      )
      return doc
    }
    if (!settings.smtpHost) {
      logger.warn(
        { leadId },
        'EmailSettings.smtpHost is empty — emails skipped for lead.',
      )
      return doc
    }
    if (!settings.ownerNotificationEmail) {
      logger.warn(
        { leadId },
        'EmailSettings.ownerNotificationEmail is empty — notification email skipped for lead.',
      )
    }

    const [brand, compliance, legalBlocks] = await Promise.all([
      req.payload.findGlobal({ slug: 'brand' }),
      req.payload.findGlobal({ slug: 'compliance' }),
      req.payload.findGlobal({ slug: 'legal-blocks' }),
    ])

    const leadName = d.name ?? 'there'
    const snapshot =
      (d as { sourceProductSnapshot?: { displayName?: string; title?: string } })
        .sourceProductSnapshot ?? {}
    const productName =
      snapshot.displayName ||
      snapshot.title ||
      (d.sourceProductType === 'general' ? 'General enquiry' : 'your enquiry')
    // Enquiry contact SLA — fixed at 2 working days. Deliberately separate from
    // the grievance resolution timeline (compliance.grievanceOfficer), which is
    // a distinct legal commitment and should not be forced to 2.
    const responseTimelineDays = 2

    const vars = {
      productName,
      leadName,
      responseTimelineDays,
    }

    const subjectAck = interpolate(
      settings.acknowledgementSubject ??
        'Thank you for your enquiry about {{productName}}',
      vars,
    )
    const openingAck = interpolate(
      settings.acknowledgementOpeningLine ??
        'Thank you for your enquiry about {{productName}}. Our team will contact you within {{responseTimelineDays}} working days.',
      vars,
    )
    const subjectNotif = interpolate(
      settings.notificationSubject ??
        'New enquiry: {{productName}} — {{leadName}}',
      vars,
    )

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? ''

    // Send both in parallel — failures are logged but never block the create.
    await Promise.all([
      settings.ownerNotificationEmail
        ? sendEmail({
            to: settings.ownerNotificationEmail,
            subject: subjectNotif,
            kind: 'notification',
            tag: 'lead-notification',
            react: leadNotif.LeadNotificationEmail({
              lead: doc as never,
              brand: brand as never,
              compliance: compliance as never,
              siteUrl,
              subject: subjectNotif,
            }),
          })
        : Promise.resolve(),
      d.email
        ? sendEmail({
            to: d.email,
            subject: subjectAck,
            kind: 'acknowledgement',
            tag: 'lead-acknowledgement',
            react: leadAck.LeadAcknowledgementEmail({
              lead: doc as never,
              brand: brand as never,
              compliance: compliance as never,
              legalBlocks: legalBlocks as never,
              siteUrl,
              subject: subjectAck,
              openingLine: openingAck,
            }),
          })
        : Promise.resolve(),
    ])
  } catch (err) {
    logger.error({ err }, 'Lead emails failed to send (lead was still saved).')
  }

  logger.info(
    { id: (doc as { id?: string | number }).id, op: operation },
    'Lead saved.',
  )
  return doc
}

export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: { singular: 'Lead', plural: 'Leads' },
  access: {
    read: canReadLeads,
    create: () => true, // Public: the lead form posts here unauthenticated.
    update: canEditLeads,
    delete: superAdminOnly,
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'email',
      'phone',
      'sourceProductType',
      'status',
      'submittedAt',
      'assignedTo',
    ],
    listSearchableFields: ['name', 'email', 'phone', 'city'],
    group: 'CRM',
    hidden: hiddenUnlessSales,
    pagination: { defaultLimit: 25 },
    description:
      'Public-form enquiries with full source context and DPDP-compliant consent records.',
  },
  defaultSort: '-submittedAt',
  hooks: {
    beforeChange: [beforeChangeLead],
    afterChange: [afterChangeLead, audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'email',
      type: 'text',
      required: true,
      validate: validateEmailField,
    },
    {
      name: 'phone',
      type: 'text',
      required: true,
      validate: validatePhoneField,
      admin: { description: 'Normalized to +91-prefixed canonical form on save.' },
    },
    { name: 'city', type: 'text', required: true },
    { name: 'pinCode', type: 'text', validate: validatePincode },
    {
      name: 'investmentAmountRange',
      type: 'select',
      required: true,
      admin: {
        description: 'Indicative range. Actual amount not captured.',
      },
      options: [
        { label: 'Under ₹1 Lakh', value: 'under_1l' },
        { label: '₹1L – ₹5L', value: '1l_5l' },
        { label: '₹5L – ₹10L', value: '5l_10l' },
        { label: '₹10L – ₹25L', value: '10l_25l' },
        { label: '₹25L – ₹1 Crore', value: '25l_1cr' },
        { label: 'Above ₹1 Crore', value: 'above_1cr' },
      ],
    },
    {
      name: 'investmentHorizon',
      type: 'select',
      options: [
        { label: 'Under 1 year', value: 'under_1y' },
        { label: '1 – 3 years', value: '1_3y' },
        { label: '3 – 5 years', value: '3_5y' },
        { label: '5 – 10 years', value: '5_10y' },
        { label: 'Above 10 years', value: 'above_10y' },
        { label: 'Not sure', value: 'not_sure' },
      ],
    },
    {
      name: 'message',
      type: 'textarea',
      validate: validateMessageLen,
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Source Context',
          description: 'Captured at submission. Read-only.',
          fields: [
            {
              name: 'sourceProductType',
              type: 'select',
              required: true,
              admin: { readOnly: true },
              options: [
                { label: 'Bond', value: 'bond' },
                { label: 'Mutual Fund', value: 'mutual_fund' },
                { label: 'Other Product', value: 'other_product' },
                { label: 'General', value: 'general' },
              ],
            },
            {
              name: 'sourceProductSlug',
              type: 'text',
              admin: {
                readOnly: true,
                description:
                  'Slug of the product at the time of enquiry. Reference only — actual product may have changed.',
              },
            },
            {
              name: 'sourceBond',
              type: 'relationship',
              relationTo: 'bonds',
              hasMany: false,
              admin: { readOnly: true, description: 'Bond record link if applicable.' },
            },
            {
              name: 'sourceMF',
              type: 'relationship',
              relationTo: 'mutual-funds',
              hasMany: false,
              admin: { readOnly: true },
            },
            {
              name: 'sourceOtherProduct',
              type: 'relationship',
              relationTo: 'other-products',
              hasMany: false,
              admin: { readOnly: true },
            },
            {
              name: 'sourceProductSnapshot',
              type: 'json',
              admin: {
                readOnly: true,
                description:
                  'Frozen JSON snapshot of the product at submission time (display name, ISIN, indicative price, indicative YTM, indicative NAV, etc.). Critical for audit.',
              },
            },
            {
              name: 'sourcePageUrl',
              type: 'text',
              admin: {
                readOnly: true,
                description: 'Full URL of the page the enquiry was submitted from.',
              },
            },
            {
              name: 'referrerUrl',
              type: 'text',
              admin: {
                readOnly: true,
                description: 'External referrer if any (e.g. google.com).',
              },
            },
            { name: 'utmSource', type: 'text', admin: { readOnly: true } },
            { name: 'utmMedium', type: 'text', admin: { readOnly: true } },
            { name: 'utmCampaign', type: 'text', admin: { readOnly: true } },
            { name: 'utmTerm', type: 'text', admin: { readOnly: true } },
            { name: 'utmContent', type: 'text', admin: { readOnly: true } },
            { name: 'userIp', type: 'text', admin: { readOnly: true } },
            { name: 'userAgent', type: 'text', admin: { readOnly: true } },
            {
              name: 'submittedAt',
              type: 'date',
              admin: { readOnly: true },
            },
          ],
        },
        {
          label: 'Consent',
          description:
            'DPDP record. Each consent is independent and unbundled. Withdrawal sets consentWithdrawnAt and disables marketing/whatsapp.',
          fields: [
            {
              name: 'consentContactGiven',
              type: 'checkbox',
              required: true,
              admin: { readOnly: true },
            },
            { name: 'consentContactAt', type: 'date', admin: { readOnly: true } },
            { name: 'consentMarketingGiven', type: 'checkbox', admin: { readOnly: true } },
            { name: 'consentMarketingAt', type: 'date', admin: { readOnly: true } },
            { name: 'consentWhatsappGiven', type: 'checkbox', admin: { readOnly: true } },
            { name: 'consentWhatsappAt', type: 'date', admin: { readOnly: true } },
            {
              name: 'ageConfirmed',
              type: 'checkbox',
              required: true,
              admin: {
                readOnly: true,
                description: '18+ self-confirmation at submission.',
              },
            },
            {
              name: 'consentVersion',
              type: 'text',
              admin: {
                readOnly: true,
                description:
                  "Version of the consent text shown at submission, e.g. 'v1-2026-06-17'. Lets us prove which text the user agreed to if the consent copy changes later.",
              },
            },
            {
              name: 'consentWithdrawnAt',
              type: 'date',
              admin: {
                description:
                  'Set when the user withdraws consent. Lead can be retained but no further marketing communication can be sent.',
              },
            },
            { name: 'consentWithdrawalReason', type: 'textarea' },
          ],
        },
        {
          label: 'CRM',
          fields: [
            {
              name: 'status',
              type: 'select',
              required: true,
              defaultValue: 'new',
              options: [
                { label: 'New', value: 'new' },
                { label: 'Contacted', value: 'contacted' },
                { label: 'Qualified', value: 'qualified' },
                { label: 'Won', value: 'won' },
                { label: 'Lost', value: 'lost' },
                { label: 'Converted (→ Customer)', value: 'converted' },
              ],
            },
            {
              name: 'assignedTo',
              type: 'relationship',
              relationTo: 'users',
              hasMany: false,
            },
            {
              name: 'convertedToCustomer',
              type: 'relationship',
              relationTo: 'customers',
              admin: {
                description:
                  'Set when this lead transacts and becomes a Customer.',
              },
            },
            { name: 'nextFollowUpAt', type: 'date' },
            {
              name: 'notes',
              type: 'array',
              labels: { singular: 'Note', plural: 'Notes' },
              fields: [
                { name: 'text', type: 'textarea', required: true },
                {
                  name: 'createdAt',
                  type: 'date',
                  admin: { readOnly: true },
                },
                {
                  name: 'createdBy',
                  type: 'relationship',
                  relationTo: 'users',
                  hasMany: false,
                  admin: { readOnly: true },
                },
              ],
            },
            {
              name: 'internalTags',
              type: 'array',
              labels: { singular: 'Internal tag', plural: 'Internal tags' },
              admin: {
                description:
                  "Internal sales tags e.g. 'hot', 'enterprise', 'follow-up-week'.",
              },
              fields: [{ name: 'tag', type: 'text', required: true }],
            },
          ],
        },
      ],
    },
  ],
}

export default Leads
