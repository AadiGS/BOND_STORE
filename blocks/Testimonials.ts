import type { Block } from 'payload'

import { validateMaxLen } from '../globals/_validators'
import { previews } from './_previews'
import { blockNameField } from './_shared'

/**
 * Customer/investor testimonials. Use real, attributable testimonials only.
 * Avoid fabricated quotes.
 */
export const Testimonials: Block = {
  slug: 'testimonials',
  labels: {
    singular: 'Testimonials — Client quotes',
    plural: 'Testimonials Blocks',
  },
  imageURL: previews.testimonials,
  imageAltText:
    'Testimonials: large quote card with author name and avatar.',
  fields: [
    blockNameField,
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'textarea' },
    {
      name: 'testimonials',
      type: 'array',
      minRows: 1,
      maxRows: 8,
      labels: { singular: 'Testimonial', plural: 'Testimonials' },
      admin: {
        description:
          "Add client testimonials. Each must be attributable to a real person (name and city minimum). Generic 'happy customer' testimonials should be avoided per advertising guidelines.",
      },
      fields: [
        {
          name: 'quote',
          type: 'textarea',
          required: true,
          validate: validateMaxLen(400),
        },
        { name: 'authorName', type: 'text', required: true },
        {
          name: 'authorTitle',
          type: 'text',
          admin: { description: "e.g. 'Retired Bank Manager, Mumbai'" },
        },
        { name: 'authorPhoto', type: 'upload', relationTo: 'media' },
        { name: 'rating', type: 'number', min: 1, max: 5 },
      ],
    },
    {
      name: 'layout',
      type: 'select',
      defaultValue: 'carousel',
      options: [
        { label: 'Carousel', value: 'carousel' },
        { label: 'Grid (2 columns)', value: 'grid_2' },
        { label: 'Grid (3 columns)', value: 'grid_3' },
      ],
    },
  ],
}

export default Testimonials
