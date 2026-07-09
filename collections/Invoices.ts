import type {
  CollectionBeforeChangeHook,
  CollectionConfig,
  Field,
} from 'payload'

import {
  canEditLeads,
  canReadLeads,
  hiddenUnlessSales,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'
import {
  autoNumberInvoice,
  recomputeAggregatesAfterChange,
  recomputeAggregatesAfterDelete,
  snapshotBondLineItems,
} from '../lib/invoice-hooks'

const audit = createAuditHooks(
  'invoices',
  (doc) => (doc?.invoiceNumber as string) || String(doc?.id ?? ''),
)

/**
 * Compute lineTotal, subtotal, totalCommission, gstAmount, grandTotal
 * before every save so admin always sees consistent numbers and the
 * Customer aggregate hook has accurate values to roll up.
 */
export const computeTotals: CollectionBeforeChangeHook = async ({ data }) => {
  // Only recompute when the caller actually sent lineItems (a full save from the
  // admin form). Partial programmatic updates — e.g. the Generate-PDF route
  // attaching pdfFile/status — must NOT run this, or it would wipe the stored
  // line items and zero the totals, then fail `lineItems` (required, minRows 1)
  // validation and abort the update.
  if (!Array.isArray(data?.lineItems)) return data
  const items = data.lineItems
  let subtotal = 0
  let totalCommission = 0
  const recomputedItems = items.map((it: Record<string, unknown>) => {
    const qty = Number(it.quantity) || 0
    const price = Number(it.unitPrice) || 0
    const commission = Number(it.commission) || 0
    const lineTotal = +(qty * price).toFixed(2)
    subtotal += lineTotal
    totalCommission += commission
    return { ...it, lineTotal }
  })
  const taxes = (data?.taxes ?? {}) as Record<string, unknown>
  const gstPercent = taxes.gstApplicable
    ? Number(taxes.gstPercent) || 0
    : 0
  const gstAmount = +((subtotal * gstPercent) / 100).toFixed(2)
  const grandTotal = +(subtotal + gstAmount).toFixed(2)
  return {
    ...data,
    lineItems: recomputedItems,
    subtotal: +subtotal.toFixed(2),
    totalCommission: +totalCommission.toFixed(2),
    taxes: { ...taxes, gstAmount },
    grandTotal,
  }
}

const lineItemFields: Field[] = [
  {
    name: 'itemType',
    type: 'select',
    required: true,
    defaultValue: 'existing_bond',
    options: [
      { label: 'Existing Listed Bond', value: 'existing_bond' },
      { label: 'New Bond (manual)', value: 'new_bond' },
      { label: 'Other Product', value: 'other_product' },
    ],
  },
  {
    name: 'linkedBond',
    type: 'relationship',
    relationTo: 'bonds',
    admin: {
      condition: (_, sib) => sib?.itemType === 'existing_bond',
      description:
        'Snapshot is taken at save time. Editing the bond later will NOT mutate this invoice.',
    },
  },
  {
    name: 'bondSnapshot',
    type: 'group',
    admin: {
      condition: (_, sib) => sib?.itemType === 'existing_bond',
      description:
        'Frozen at first save. Editable per-invoice without touching the public listing.',
    },
    fields: [
      { name: 'isin', type: 'text' },
      { name: 'displayName', type: 'text' },
      { name: 'couponRate', type: 'number' },
      { name: 'faceValue', type: 'number' },
      { name: 'maturityDate', type: 'date' },
      {
        name: 'listedSellPrice',
        type: 'number',
        admin: {
          description: 'Value at the time the snapshot was taken.',
        },
      },
    ],
  },
  {
    name: 'newBondData',
    type: 'group',
    admin: {
      condition: (_, sib) => sib?.itemType === 'new_bond',
      description:
        'Manual entry — does NOT publish to the public Bonds catalog.',
    },
    fields: [
      { name: 'isin', type: 'text' },
      { name: 'issuerName', type: 'text' },
      { name: 'displayName', type: 'text' },
      { name: 'couponRate', type: 'number' },
      { name: 'faceValue', type: 'number' },
      { name: 'maturityDate', type: 'date' },
      { name: 'rating', type: 'text' },
    ],
  },
  {
    name: 'otherProductSubType',
    type: 'text',
    admin: {
      condition: (_, sib) => sib?.itemType === 'other_product',
      description: 'e.g. "FD", "Pre-IPO Equity", "Term Insurance".',
    },
  },
  {
    name: 'itemName',
    type: 'text',
    required: true,
    admin: { description: 'Line description as printed on PDF.' },
  },
  {
    name: 'quantity',
    type: 'number',
    required: true,
    min: 1,
    defaultValue: 1,
  },
  { name: 'unitPrice', type: 'number', required: true, min: 0 },
  {
    name: 'commission',
    type: 'number',
    defaultValue: 0,
    min: 0,
    admin: {
      description:
        'Broker commission earned on this line. Rolled up into Customer.lifetimeCommission.',
    },
  },
  {
    name: 'lineTotal',
    type: 'number',
    admin: { readOnly: true, description: 'qty × unitPrice — auto.' },
  },
  {
    name: 'extensibleFields',
    type: 'array',
    admin: {
      condition: (_, sib) => sib?.itemType === 'other_product',
      description:
        'Arbitrary key/value pairs for product-specific data (e.g. policy number, tenure, AMC).',
    },
    fields: [
      { name: 'label', type: 'text', required: true },
      { name: 'value', type: 'text', required: true },
    ],
  },
]

export const Invoices: CollectionConfig = {
  slug: 'invoices',
  labels: { singular: 'Invoice', plural: 'Invoices' },
  admin: {
    useAsTitle: 'invoiceNumber',
    defaultColumns: [
      'invoiceNumber',
      'invoiceDate',
      'customer',
      'grandTotal',
      'status',
      'pdf',
    ],
    listSearchableFields: ['invoiceNumber'],
    group: 'CRM',
    hidden: hiddenUnlessSales,
    components: {
      edit: {
        beforeDocumentControls: [
          '@/components/admin/GeneratePDFButton#default',
        ],
      },
    },
  },
  access: {
    read: canReadLeads,
    create: canEditLeads,
    update: canEditLeads,
    delete: superAdminOnly,
  },
  hooks: {
    beforeChange: [autoNumberInvoice, snapshotBondLineItems, computeTotals],
    afterChange: [audit.afterChange, recomputeAggregatesAfterChange],
    afterDelete: [audit.afterDelete, recomputeAggregatesAfterDelete],
  },
  fields: [
    {
      name: 'invoiceNumber',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description:
          'Auto-generated on first save (INV-YYYY-NNNN) unless manually set.',
      },
    },
    {
      name: 'invoiceDate',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { date: { pickerAppearance: 'dayOnly' } },
      index: true,
    },
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      index: true,
    },
    {
      name: 'productType',
      type: 'select',
      required: true,
      defaultValue: 'existing_bond',
      options: [
        { label: 'Existing Bond', value: 'existing_bond' },
        { label: 'New Bond', value: 'new_bond' },
        { label: 'Other Product', value: 'other_product' },
        { label: 'Mixed', value: 'mixed' },
      ],
      admin: {
        description:
          'High-level classification. Line items may individually differ.',
      },
    },
    {
      name: 'lineItems',
      type: 'array',
      required: true,
      minRows: 1,
      fields: lineItemFields,
    },

    {
      type: 'collapsible',
      label: 'Totals',
      admin: { initCollapsed: false },
      fields: [
        { name: 'subtotal', type: 'number', admin: { readOnly: true } },
        {
          name: 'totalCommission',
          type: 'number',
          admin: { readOnly: true },
        },
        {
          name: 'taxes',
          type: 'group',
          fields: [
            {
              name: 'gstApplicable',
              type: 'checkbox',
              defaultValue: false,
            },
            {
              name: 'gstPercent',
              type: 'number',
              defaultValue: 18,
              min: 0,
              max: 100,
              admin: {
                condition: (_, sib) => Boolean(sib?.gstApplicable),
              },
            },
            { name: 'gstAmount', type: 'number', admin: { readOnly: true } },
          ],
        },
        { name: 'grandTotal', type: 'number', admin: { readOnly: true } },
      ],
    },

    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description:
          'Free-text. Prints under the line-item table on the PDF.',
      },
    },

    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Generated', value: 'generated' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    {
      name: 'pdfFile',
      type: 'upload',
      relationTo: 'secure-media',
      admin: {
        description:
          'PDF artifact in the auth-gated SecureMedia collection. Populated by the generate endpoint. Replaces the legacy `pdf` field; see scripts/migrate-invoice-files.ts.',
      },
    },
    {
      name: 'pdf',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'DEPRECATED — legacy public-Media pointer. Kept only so the migration script can find historical PDFs and move them to pdfFile. Do NOT set on new invoices.',
        condition: (data) => Boolean(data?.pdf),
        readOnly: true,
      },
    },
    {
      name: 'generatedAt',
      type: 'date',
      admin: {
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'generatedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true },
    },
  ],
  timestamps: true,
}

export default Invoices
