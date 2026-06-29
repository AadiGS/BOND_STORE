import type {
  CollectionBeforeValidateHook,
  CollectionConfig,
  FieldHook,
} from 'payload'

import {
  canEditContent,
  hiddenUnlessContent,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks('banners', undefined, {
  // Banners render in the homepage and may render in layout-level slots.
  // Layout revalidation is the safe broad invalidation.
  afterChange: () => ({ layout: true as const }),
  afterDelete: () => ({ layout: true as const }),
})
import { validateCtaLabel } from '../globals/_validators'
import { slugify } from '../lib/slugify'

const slugifyFromName: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const name = (siblingData as { name?: string } | undefined)?.name
  if (typeof name === 'string' && name.length > 0) return slugify(name)
  return value
}

type BannerData = Record<string, unknown> & {
  status?: string
  startDate?: string | Date
  endDate?: string | Date
}

const autoComputeStatus: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data
  const d = data as BannerData

  // Respect explicit draft/archived states.
  if (d.status === 'draft' || d.status === 'archived') return d

  if (!d.startDate || !d.endDate) return d
  const start = new Date(d.startDate as string | Date).getTime()
  const end = new Date(d.endDate as string | Date).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return d

  const now = Date.now()
  if (now < start) d.status = 'scheduled'
  else if (now <= end) d.status = 'active'
  else d.status = 'expired'

  return d
}

const validateEndAfterStart = (
  value: unknown,
  { siblingData }: { siblingData: { startDate?: string | Date } },
): string | true => {
  if (!value || !siblingData?.startDate) return true
  const start = new Date(siblingData.startDate as string | Date).getTime()
  const end = new Date(value as string | Date).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return true
  if (end <= start) return 'End date must be after start date.'
  return true
}

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Banner', plural: 'Banners' },
  access: {
    read: readPublic,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'name',
    defaultColumns: ['name', 'status', 'startDate', 'endDate', 'sortOrder'],
    group: 'Content',
    description:
      'Scheduled banners that can appear across multiple pages. Status auto-computes from start/end dates unless manually set to draft or archived.',
  },
  hooks: {
    beforeValidate: [autoComputeStatus],
    afterChange: [audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: "Internal name e.g. 'Festive Offer Oct 2026'." },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeChange: [slugifyFromName] },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Active', value: 'active' },
        { label: 'Expired', value: 'expired' },
        { label: 'Archived', value: 'archived' },
      ],
      admin: {
        description:
          "Auto-computed from start/end dates. Manually set to 'draft' or 'archived' to disable auto-compute.",
      },
    },
    {
      name: 'imageDesktop',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'imageMobile',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'textarea' },
    {
      name: 'ctaLabel',
      type: 'text',
      defaultValue: 'Enquire Now',
      validate: validateCtaLabel,
    },
    { name: 'ctaLink', type: 'text' },
    {
      name: 'targetPages',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Homepage', value: 'homepage' },
        { label: 'Bonds Listing', value: 'bonds_listing' },
        { label: 'Mutual Funds Listing', value: 'mf_listing' },
        { label: 'Any Product Detail', value: 'any_product_detail' },
        { label: 'Footer (above)', value: 'footer_above' },
      ],
      admin: { description: 'Where this banner appears.' },
    },
    { name: 'startDate', type: 'date', required: true },
    {
      name: 'endDate',
      type: 'date',
      required: true,
      validate: validateEndAfterStart,
    },
    { name: 'sortOrder', type: 'number', defaultValue: 100 },
  ],
}

export default Banners
