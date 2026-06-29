import type { CollectionConfig } from 'payload'

import {
  canEditContent,
  hiddenUnlessContent,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'
import { validateMaxLen } from '../globals/_validators'

const audit = createAuditHooks(
  'faqs',
  (doc) => doc?.question as string,
  {
    // FAQs surface in FAQ-accordion blocks across multiple pages — broad
    // layout invalidation is simpler than tracking which Pages reference
    // which FAQ category.
    afterChange: () => ({ layout: true as const }),
    afterDelete: () => ({ layout: true as const }),
  },
)

const categoryOptions = [
  { label: 'General', value: 'general' },
  { label: 'Bonds', value: 'bonds' },
  { label: 'Mutual Funds', value: 'mutual_funds' },
  { label: 'Tax', value: 'tax' },
  { label: 'KYC', value: 'kyc' },
  { label: 'Transactions', value: 'transactions' },
  { label: 'Other', value: 'other' },
]

const locationOptions = [
  { label: 'Homepage', value: 'homepage' },
  { label: 'Bonds Listing', value: 'bonds_listing' },
  { label: 'Bonds Detail', value: 'bonds_detail' },
  { label: 'MF Listing', value: 'mf_listing' },
  { label: 'MF Detail', value: 'mf_detail' },
  { label: 'FAQ Page', value: 'faq_page' },
  { label: 'Contact Page', value: 'contact_page' },
]

export const FAQs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: 'FAQ', plural: 'FAQs' },
  access: {
    read: readPublic,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'question',
    defaultColumns: ['question', 'category', 'sortOrder', 'isPublished'],
    listSearchableFields: ['question'],
    description:
      'Frequently asked questions. Surface on different pages via the "Show on" field.',
  },
  hooks: {
    afterChange: [audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    {
      name: 'question',
      type: 'text',
      required: true,
      validate: validateMaxLen(200),
    },
    {
      name: 'answer',
      type: 'richText',
      required: true,
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'general',
      options: categoryOptions,
    },
    {
      name: 'relatedProducts',
      type: 'relationship',
      relationTo: ['bonds', 'mutual-funds', 'other-products'],
      hasMany: true,
      admin: {
        description:
          'Polymorphic — pick one or more items from any of bonds, mutual funds, or other products.',
      },
    },
    {
      name: 'showOn',
      type: 'array',
      labels: { singular: 'Surface', plural: 'Surfaces' },
      fields: [
        {
          name: 'location',
          type: 'select',
          required: true,
          defaultValue: 'faq_page',
          options: locationOptions,
        },
      ],
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 100,
    },
    {
      name: 'isPublished',
      type: 'checkbox',
      defaultValue: true,
    },
  ],
}

export default FAQs
