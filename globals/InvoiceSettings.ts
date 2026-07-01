import type { GlobalConfig } from 'payload'

import { canAccessSecureFiles, canEditSiteSettings } from '../access'

export const InvoiceSettings: GlobalConfig = {
  slug: 'invoice-settings',
  label: 'Invoice Settings',
  admin: {
    group: 'CRM',
    description:
      'Letterhead, GST defaults, invoice-number sequence, and customer segmentation thresholds. CONTAINS PII (firm GSTIN, PAN, bank details) — read access is gated to super_admin + sales.',
  },
  access: {
    // PII inside: bank account, GSTIN, PAN, letterhead pointer. Same gate as
    // Invoices + Customers (canAccessSecureFiles == super_admin + sales).
    read: canAccessSecureFiles,
    update: canEditSiteSettings,
  },
  fields: [
    {
      name: 'letterheadSecure',
      type: 'upload',
      relationTo: 'secure-media',
      admin: {
        description:
          'PDF letterhead in the auth-gated SecureMedia collection. PREFERRED — used as the background of every generated invoice PDF.',
      },
    },
    {
      name: 'signatureSecure',
      type: 'upload',
      relationTo: 'secure-media',
      admin: {
        description:
          'Optional. Stamped above the authorised-signatory line.',
      },
    },
    {
      name: 'letterhead',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'DEPRECATED — legacy public-Media letterhead pointer. Kept only so the migration script can move historical letterheads to letterheadSecure.',
        condition: (data) => Boolean(data?.letterhead),
        readOnly: true,
      },
    },
    {
      name: 'signature',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'DEPRECATED — legacy public-Media signature pointer. Migration moves this to signatureSecure.',
        condition: (data) => Boolean(data?.signature),
        readOnly: true,
      },
    },
    {
      name: 'firmGstin',
      type: 'text',
      label: 'Our firm GSTIN',
      admin: { description: 'Printed in the invoice header. Optional.' },
    },
    {
      name: 'panNumber',
      type: 'text',
      label: 'Our firm PAN',
    },
    {
      name: 'defaultTerms',
      type: 'textarea',
      admin: {
        description:
          'Boilerplate that prints below the line items. Multi-line.',
      },
    },
    {
      name: 'bankDetails',
      type: 'group',
      fields: [
        { name: 'accountName', type: 'text' },
        { name: 'accountNumber', type: 'text' },
        { name: 'ifsc', type: 'text' },
        { name: 'bankName', type: 'text' },
        { name: 'branch', type: 'text' },
      ],
    },

    {
      name: 'invoiceNumberPrefix',
      type: 'text',
      defaultValue: 'INV',
      required: true,
    },
    {
      name: 'nextInvoiceSequence',
      type: 'number',
      defaultValue: 1,
      required: true,
      min: 1,
      admin: {
        description:
          'Next sequence value used for INV-YYYY-NNNN. Auto-incremented on each generation. Edit manually only if you know what you are doing.',
      },
    },

    {
      name: 'defaultGstPercent',
      type: 'number',
      defaultValue: 18,
      min: 0,
      max: 100,
    },

    {
      name: 'segmentation',
      type: 'group',
      label: 'Customer segmentation thresholds (₹)',
      admin: {
        description: 'Rupee thresholds that drive Customer.segment.',
      },
      fields: [
        {
          name: 'vipMin',
          type: 'number',
          defaultValue: 50_000_000,
          required: true,
        },
        {
          name: 'highValueMin',
          type: 'number',
          defaultValue: 5_000_000,
          required: true,
        },
        {
          name: 'midValueMin',
          type: 'number',
          defaultValue: 500_000,
          required: true,
        },
        {
          name: 'inactiveAfterDays',
          type: 'number',
          defaultValue: 365,
          required: true,
          admin: {
            description:
              'Customers with no invoice in this many days drop to "inactive".',
          },
        },
      ],
    },
  ],
}

export default InvoiceSettings
