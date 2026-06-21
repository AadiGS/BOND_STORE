import type { Block } from 'payload'

import { validateMaxLen } from '../globals/_validators'
import { previews } from './_previews'
import { blockNameField, layoutOptions } from './_shared'

export const FeaturedByTag: Block = {
  slug: 'featured-by-tag',
  labels: {
    singular: 'Featured by Tag — Auto-show products matching a tag',
    plural: 'Featured by Tag blocks',
  },
  imageURL: previews.featuredByTag,
  imageAltText:
    'Featured by tag: auto-pulled row of cards filtered by a tag.',
  fields: [
    blockNameField,
    {
      name: 'headline',
      type: 'text',
      validate: validateMaxLen(80),
      admin: {
        description:
          'Optional section heading. If empty, no heading is rendered.',
      },
    },
    { name: 'subheadline', type: 'textarea' },
    {
      name: 'sourceCollection',
      type: 'select',
      required: true,
      options: [
        { label: 'Bonds', value: 'bonds' },
        { label: 'Mutual Funds', value: 'mutual_funds' },
        { label: 'Other Products', value: 'other_products' },
      ],
    },
    {
      name: 'tag',
      type: 'relationship',
      relationTo: 'tags',
      required: true,
      admin: {
        description:
          "Pick a tag whose 'appliesTo' matches the source collection above.",
      },
    },
    {
      name: 'maxItems',
      type: 'number',
      defaultValue: 6,
      min: 1,
      max: 24,
    },
    {
      name: 'layout',
      type: 'select',
      defaultValue: 'grid_3',
      options: layoutOptions,
    },
    {
      name: 'sortBy',
      type: 'select',
      defaultValue: 'listingPriority',
      options: [
        { label: 'Listing Priority', value: 'listingPriority' },
        { label: 'Newest first', value: 'newest' },
        { label: 'YTM (high → low)', value: 'ytm_desc' },
        { label: 'Tenure (short → long)', value: 'tenure_asc' },
        { label: 'Yield (high → low)', value: 'yield_desc' },
      ],
    },
    {
      name: 'viewAllLink',
      type: 'text',
      admin: {
        description:
          "Optional 'View all' link. If empty, no link shown.",
      },
    },
  ],
}

export default FeaturedByTag
