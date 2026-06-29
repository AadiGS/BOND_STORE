import type { CollectionConfig, FieldHook } from 'payload'

import {
  canEditContent,
  hiddenUnlessContent,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'
import { validateHexColor } from '../globals/_validators'
import { slugify } from '../lib/slugify'

const audit = createAuditHooks('tags', undefined, {
  // Tags drive Featured-by-Tag blocks across the site — broad invalidation.
  afterChange: () => ({ layout: true as const }),
  afterDelete: () => ({ layout: true as const }),
})

const slugifyFromName: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const name = (siblingData as { name?: string } | undefined)?.name
  if (typeof name === 'string' && name.length > 0) return slugify(name)
  return value
}

const appliesToOptions = [
  { label: 'Bonds', value: 'bonds' },
  { label: 'Mutual Funds', value: 'mutual_funds' },
  { label: 'Other Products', value: 'other_products' },
  { label: 'All', value: 'all' },
]

export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: 'Tag', plural: 'Tags' },
  access: {
    read: readPublic,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'sortOrder', 'appliesTo'],
    listSearchableFields: ['name', 'slug', 'description'],
    description:
      'Categorize bonds, mutual funds, and other products. Different from Badges, which are visual flair on cards.',
  },
  hooks: {
    afterChange: [audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description:
          'Auto-generated from name on save; lowercase, hyphenated. You can override.',
      },
      hooks: { beforeChange: [slugifyFromName] },
    },
    {
      name: 'textColor',
      type: 'text',
      defaultValue: '#FFFFFF',
      validate: validateHexColor,
      admin: { description: 'Hex color e.g. #FFFFFF' },
    },
    {
      name: 'bgColor',
      type: 'text',
      defaultValue: '#1A2B6D',
      validate: validateHexColor,
      admin: { description: 'Hex color e.g. #1A2B6D' },
    },
    {
      name: 'icon',
      type: 'text',
      admin: {
        description:
          "Lucide icon name e.g. 'trending-up', 'shield', 'star'. See lucide.dev/icons for the full list.",
      },
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 100,
      admin: {
        description:
          'Lower numbers appear first on listing pages. Default 100. Use 10, 20, 30 for featured tags.',
      },
    },
    { name: 'description', type: 'textarea' },
    {
      name: 'appliesTo',
      type: 'select',
      required: true,
      defaultValue: 'all',
      options: appliesToOptions,
      admin: { description: 'Which catalog this tag can be applied to.' },
    },
  ],
}

export default Tags
