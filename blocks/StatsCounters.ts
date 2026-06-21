import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

export const StatsCounters: Block = {
  slug: 'stats-counters',
  labels: {
    singular: 'Stats Counters — 2–4 big numbers',
    plural: 'Stats Counters blocks',
  },
  imageURL: previews.statsCounters,
  imageAltText:
    'Stats counters: row of large numbers with captions, often animated.',
  fields: [
    blockNameField,
    { name: 'headline', type: 'text' },
    {
      name: 'stats',
      type: 'array',
      minRows: 1,
      maxRows: 6,
      labels: { singular: 'Stat', plural: 'Stats' },
      fields: [
        {
          name: 'value',
          type: 'text',
          required: true,
          admin: {
            description:
              "The number/text to display large. e.g. '50000', '20', 'AAA'.",
          },
        },
        {
          name: 'prefix',
          type: 'text',
          admin: { description: "Optional prefix e.g. '₹', '+'" },
        },
        {
          name: 'suffix',
          type: 'text',
          admin: { description: "Optional suffix e.g. '+', 'Cr', '%', ' Years'" },
        },
        {
          name: 'label',
          type: 'text',
          required: true,
          admin: { description: 'Caption below the value.' },
        },
        {
          name: 'icon',
          type: 'text',
          admin: { description: 'Lucide icon name' },
        },
      ],
    },
    {
      name: 'layout',
      type: 'select',
      defaultValue: 'grid_3',
      options: [
        { label: 'Grid (2 columns)', value: 'grid_2' },
        { label: 'Grid (3 columns)', value: 'grid_3' },
        { label: 'Grid (4 columns)', value: 'grid_4' },
      ],
    },
    {
      name: 'animate',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description: 'Animate counters from 0 to value on scroll into view.',
      },
    },
  ],
}

export default StatsCounters
