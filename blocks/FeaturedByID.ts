import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField, layoutOptions } from './_shared'

/**
 * Manually pick specific items to feature. Useful for hand-curated highlights.
 * Use FeaturedByTag for auto-curated sections.
 */
export const FeaturedByID: Block = {
  slug: 'featured-by-id',
  labels: {
    singular: 'Featured by ID — Hand-pick specific products',
    plural: 'Featured by ID blocks',
  },
  imageURL: previews.featuredById,
  imageAltText:
    'Featured by ID: hand-picked row of cards (pinned items).',
  fields: [
    blockNameField,
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'textarea' },
    {
      name: 'bonds',
      type: 'relationship',
      relationTo: 'bonds',
      hasMany: true,
      validate: (value: unknown) => {
        if (Array.isArray(value) && value.length > 12) {
          return 'Maximum 12 items allowed per type for performance reasons.'
        }
        return true
      },
      admin: {
        description:
          'Hand-pick specific bonds, mutual funds, or other products to feature. Up to ~12 items recommended for performance. Items appear in pick order.',
      },
    },
    {
      name: 'mutualFunds',
      type: 'relationship',
      relationTo: 'mutual-funds',
      hasMany: true,
      validate: (value: unknown) => {
        if (Array.isArray(value) && value.length > 12) {
          return 'Maximum 12 items allowed per type for performance reasons.'
        }
        return true
      },
      admin: {
        description: 'Hand-pick mutual funds. Max 12 enforced.',
      },
    },
    {
      name: 'otherProducts',
      type: 'relationship',
      relationTo: 'other-products',
      hasMany: true,
      validate: (value: unknown) => {
        if (Array.isArray(value) && value.length > 12) {
          return 'Maximum 12 items allowed per type for performance reasons.'
        }
        return true
      },
      admin: {
        description: 'Hand-pick other products. Max 12 enforced.',
      },
    },
    {
      name: 'layout',
      type: 'select',
      defaultValue: 'grid_3',
      options: layoutOptions,
    },
  ],
}

export default FeaturedByID
