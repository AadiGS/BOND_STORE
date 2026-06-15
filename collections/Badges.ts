import type { CollectionConfig } from 'payload'

import { authenticated, readPublic } from '../access'
import { validateHexColor } from '../globals/_validators'

const appliesToOptions = [
  { label: 'Bonds', value: 'bonds' },
  { label: 'Mutual Funds', value: 'mutual_funds' },
  { label: 'Other Products', value: 'other_products' },
  { label: 'All', value: 'all' },
]

export const Badges: CollectionConfig = {
  slug: 'badges',
  labels: { singular: 'Badge', plural: 'Badges' },
  access: {
    read: readPublic,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['name', 'label', 'appliesTo'],
    description:
      'Visual flair on product cards (e.g. "Closing Soon", "High Yield", "New Issue"). For categorization use Tags.',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: "Internal name e.g. 'closing-soon'" },
    },
    {
      name: 'label',
      type: 'text',
      required: true,
      admin: { description: "Display text e.g. 'Closing Soon'" },
    },
    {
      name: 'color',
      type: 'text',
      defaultValue: '#DC2626',
      validate: validateHexColor,
      admin: { description: 'Hex color e.g. #DC2626' },
    },
    {
      name: 'bgColor',
      type: 'text',
      defaultValue: '#FEE2E2',
      validate: validateHexColor,
      admin: { description: 'Hex color e.g. #FEE2E2' },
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
      name: 'appliesTo',
      type: 'select',
      required: true,
      defaultValue: 'all',
      options: appliesToOptions,
      admin: { description: 'Which catalog this badge can be applied to.' },
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 100,
      admin: { description: 'Lower numbers appear first on cards.' },
    },
  ],
}

export default Badges
