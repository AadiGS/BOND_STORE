import type { CollectionBeforeDeleteHook, CollectionConfig } from 'payload'

import {
  canEditLeads,
  canReadLeads,
  hiddenUnlessSales,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks(
  'customers',
  (doc) => (doc?.name as string) || (doc?.email as string),
)

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][Z][0-9A-Z]$/

/**
 * Prevent deletion when invoices or other records still reference this
 * customer. Without this guard Postgres throws a FK-constraint error that
 * Payload surfaces as the unhelpful "An unknown error has occurred" toast.
 */
const blockDeleteWhenReferenced: CollectionBeforeDeleteHook = async ({
  id,
  req,
}) => {
  const invoices = await req.payload.find({
    collection: 'invoices',
    where: { customer: { equals: id } },
    limit: 0,
    depth: 0,
  })

  if (invoices.totalDocs > 0) {
    throw new Error(
      `Cannot delete this customer — ${invoices.totalDocs} invoice${invoices.totalDocs === 1 ? '' : 's'} still reference${invoices.totalDocs === 1 ? 's' : ''} them. ` +
      'Re-assign or delete those invoices first.',
    )
  }

  const secureMedia = await req.payload.find({
    collection: 'secure-media',
    where: { relatedCustomer: { equals: id } },
    limit: 0,
    depth: 0,
  })

  if (secureMedia.totalDocs > 0) {
    throw new Error(
      `Cannot delete this customer — ${secureMedia.totalDocs} secure file${secureMedia.totalDocs === 1 ? '' : 's'} still reference${secureMedia.totalDocs === 1 ? 's' : ''} them. ` +
      'Re-assign or delete those files first.',
    )
  }

  const leads = await req.payload.find({
    collection: 'leads',
    where: { convertedToCustomer: { equals: id } },
    limit: 0,
    depth: 0,
  })

  if (leads.totalDocs > 0) {
    throw new Error(
      `Cannot delete this customer — ${leads.totalDocs} lead${leads.totalDocs === 1 ? '' : 's'} still reference${leads.totalDocs === 1 ? 's' : ''} them as converted. ` +
      'Unlink those leads first.',
    )
  }
}

export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Customer', plural: 'Customers' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'email',
      'phone',
      'segment',
      'lifetimeInvested',
      'lastPurchaseAt',
    ],
    listSearchableFields: ['name', 'email', 'phone', 'panNumber'],
    group: 'CRM',
    hidden: hiddenUnlessSales,
    description:
      'Customers who have transacted. Aggregates (invested, commission, segment) auto-maintained by Invoice hooks — do not edit directly.',
  },
  access: {
    read: canReadLeads,
    create: canEditLeads,
    update: canEditLeads,
    delete: superAdminOnly,
  },
  hooks: {
    afterChange: [audit.afterChange],
    beforeDelete: [blockDeleteWhenReferenced],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    { name: 'name', type: 'text', required: true, index: true },
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      index: true,
    },
    { name: 'phone', type: 'text', required: true, index: true },
    {
      name: 'panNumber',
      type: 'text',
      label: 'PAN',
      index: true,
      validate: (v: unknown) => {
        if (!v) return true
        return typeof v === 'string' && PAN_RE.test(v)
          ? true
          : 'PAN must be 10 chars: AAAAA9999A.'
      },
    },
    {
      name: 'gstin',
      type: 'text',
      label: 'GSTIN (optional, B2B)',
      validate: (v: unknown) => {
        if (!v) return true
        return typeof v === 'string' && GSTIN_RE.test(v)
          ? true
          : 'GSTIN must be 15 chars in standard format.'
      },
    },
    {
      name: 'billingAddress',
      type: 'textarea',
      admin: {
        description: 'Printed on invoices. Multi-line; line breaks preserved.',
      },
    },

    {
      type: 'collapsible',
      label: 'Aggregates (auto-maintained)',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'lifetimeInvested',
          type: 'number',
          defaultValue: 0,
          min: 0,
          admin: {
            readOnly: true,
            description:
              'Sum of all invoice grand totals (status = generated).',
          },
          index: true,
        },
        {
          name: 'lifetimeCommission',
          type: 'number',
          defaultValue: 0,
          min: 0,
          admin: {
            readOnly: true,
            description:
              'Sum of all line-item commissions across generated invoices.',
          },
          index: true,
        },
        {
          name: 'invoiceCount',
          type: 'number',
          defaultValue: 0,
          min: 0,
          admin: { readOnly: true },
        },
        {
          name: 'firstPurchaseAt',
          type: 'date',
          admin: {
            readOnly: true,
            date: { pickerAppearance: 'dayOnly' },
          },
        },
        {
          name: 'lastPurchaseAt',
          type: 'date',
          admin: {
            readOnly: true,
            date: { pickerAppearance: 'dayOnly' },
          },
          index: true,
        },
      ],
    },

    {
      name: 'segment',
      type: 'select',
      defaultValue: 'starter',
      index: true,
      options: [
        { label: 'VIP', value: 'vip' },
        { label: 'High Value', value: 'high_value' },
        { label: 'Mid Value', value: 'mid_value' },
        { label: 'Starter', value: 'starter' },
        { label: 'Inactive', value: 'inactive' },
      ],
      admin: {
        description:
          'Auto-derived from lifetimeInvested + recency unless segmentManualOverride is on. Thresholds in InvoiceSettings global.',
      },
    },
    {
      name: 'segmentManualOverride',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'When ticked, the Invoice hook will NOT recompute the segment. Use for VIP pinning or manual reclassification.',
      },
    },

    {
      name: 'sourceLead',
      type: 'relationship',
      relationTo: 'leads',
      admin: {
        description:
          'The Lead record this customer was converted from (if any).',
      },
    },
    {
      name: 'assignedTo',
      type: 'relationship',
      relationTo: 'users',
      admin: { description: 'Relationship manager / account owner.' },
    },
    {
      name: 'notes',
      type: 'array',
      fields: [
        { name: 'text', type: 'textarea', required: true },
        {
          name: 'createdAt',
          type: 'date',
          admin: {
            readOnly: true,
            date: { pickerAppearance: 'dayAndTime' },
          },
        },
        {
          name: 'createdBy',
          type: 'relationship',
          relationTo: 'users',
          admin: { readOnly: true },
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'Purchase history & aggregates',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'customerHistoryView',
          type: 'ui',
          admin: {
            components: {
              Field: '@/components/admin/CustomerHistory#default',
            },
          },
        },
      ],
    },
  ],
  timestamps: true,
}

export default Customers
