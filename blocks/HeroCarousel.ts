import type { Block } from 'payload'

import { validateCtaLabel } from '../globals/_validators'
import { previews } from './_previews'
import { blockNameField } from './_shared'

export const HeroCarousel: Block = {
  slug: 'hero-carousel',
  labels: {
    singular: 'Hero Carousel — Rotating slides',
    plural: 'Hero Carousels',
  },
  imageURL: previews.heroCarousel,
  imageAltText: 'Hero carousel: rotating slides with indicator dots.',
  fields: [
    blockNameField,
    {
      type: 'collapsible',
      label: 'Slides',
      fields: [
        {
          name: 'slides',
          type: 'array',
          minRows: 1,
          maxRows: 8,
          labels: { singular: 'Slide', plural: 'Slides' },
          fields: [
            { name: 'headline', type: 'text', required: true },
            { name: 'subheadline', type: 'textarea' },
            {
              name: 'backgroundImage',
              type: 'upload',
              relationTo: 'media',
              required: true,
            },
            {
              name: 'ctaLabel',
              type: 'text',
              defaultValue: 'Enquire Now',
              validate: validateCtaLabel,
            },
            { name: 'ctaLink', type: 'text' },
            {
              name: 'textColor',
              type: 'select',
              defaultValue: 'light',
              options: [
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Behavior',
      admin: { initCollapsed: true },
      fields: [
        { name: 'autoplay', type: 'checkbox', defaultValue: true },
        {
          name: 'autoplayIntervalMs',
          type: 'number',
          defaultValue: 5000,
          admin: { description: 'Milliseconds between slides' },
        },
        { name: 'showIndicators', type: 'checkbox', defaultValue: true },
        { name: 'showArrows', type: 'checkbox', defaultValue: true },
      ],
    },
  ],
}

export default HeroCarousel
