import type { CollectionConfig, Field, FieldHook } from 'payload'

import {
  canEditContent,
  hiddenUnlessContent,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'
import { slugify } from '../lib/slugify'

const audit = createAuditHooks('menus', undefined, {
  afterChange: () => ({ layout: true as const }),
  afterDelete: () => ({ layout: true as const }),
})

const slugifyFromName: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const name = (siblingData as { name?: string } | undefined)?.name
  if (typeof name === 'string' && name.length > 0) return slugify(name)
  return value
}

const linkTypeOptions = [
  { label: 'Internal page', value: 'internal' },
  { label: 'External URL', value: 'external' },
]

type LinkSibling = { linkType?: 'internal' | 'external' }

const leafLinkFields: Field[] = [
  { name: 'label', type: 'text', required: true },
  {
    name: 'linkType',
    type: 'select',
    required: true,
    defaultValue: 'internal',
    options: linkTypeOptions,
  },
  {
    name: 'internalUrl',
    type: 'text',
    admin: {
      description: 'e.g. /bonds, /about',
      condition: (_data, siblingData) =>
        (siblingData as LinkSibling)?.linkType === 'internal',
    },
    validate: (value: unknown, { siblingData }: { siblingData: LinkSibling }) => {
      if (siblingData?.linkType === 'internal' && !value) {
        return 'Internal URL is required when link type is internal.'
      }
      return true
    },
  },
  {
    name: 'externalUrl',
    type: 'text',
    admin: {
      condition: (_data, siblingData) =>
        (siblingData as LinkSibling)?.linkType === 'external',
    },
    validate: (value: unknown, { siblingData }: { siblingData: LinkSibling }) => {
      if (siblingData?.linkType === 'external' && !value) {
        return 'External URL is required when link type is external.'
      }
      return true
    },
  },
  { name: 'openInNewTab', type: 'checkbox', defaultValue: false },
  { name: 'sortOrder', type: 'number', defaultValue: 100 },
]

const locationOptions = [
  { label: 'Header (secondary)', value: 'header_secondary' },
  { label: 'Footer column 1', value: 'footer_col_1' },
  { label: 'Footer column 2', value: 'footer_col_2' },
  { label: 'Footer column 3', value: 'footer_col_3' },
  { label: 'Footer column 4', value: 'footer_col_4' },
  { label: 'Mobile drawer', value: 'mobile_drawer' },
  { label: 'Sidebar', value: 'sidebar' },
]

export const Menus: CollectionConfig = {
  slug: 'menus',
  labels: { singular: 'Menu', plural: 'Menus' },
  access: {
    read: readPublic,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'name',
    defaultColumns: ['name', 'location'],
    description:
      'Reusable navigation lists. Separate from the Header global. One level of nested children is supported.',
  },
  hooks: {
    afterChange: [audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: {
        description: "Internal identifier e.g. 'footer-products', 'mobile-main'",
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeChange: [slugifyFromName] },
      admin: { description: 'Auto-generated from name on save; you can override.' },
    },
    {
      name: 'location',
      type: 'select',
      required: true,
      options: locationOptions,
    },
    {
      name: 'items',
      type: 'array',
      maxRows: 12,
      labels: { singular: 'Item', plural: 'Items' },
      fields: [
        ...leafLinkFields,
        {
          name: 'children',
          type: 'array',
          maxRows: 6,
          labels: { singular: 'Child link', plural: 'Child links' },
          admin: { description: 'Optional dropdown under this item.' },
          fields: leafLinkFields,
        },
      ],
    },
  ],
}

export default Menus
