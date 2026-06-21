import type { Block } from 'payload'

import { validateCtaLabel, validateMaxLen } from '../globals/_validators'
import { previews } from './_previews'
import { blockNameField } from './_shared'

export const Hero: Block = {
  slug: 'hero',
  labels: {
    singular: 'Hero — Headline + subhead + CTA, optional image',
    plural: 'Heroes',
  },
  imageURL: previews.hero,
  imageAltText: 'Hero block: large heading with subtitle and primary CTA.',
  fields: [
    blockNameField,
    {
      type: 'collapsible',
      label: 'Content',
      fields: [
        {
          name: 'headline',
          type: 'text',
          required: true,
          validate: validateMaxLen(120),
        },
        {
          name: 'subheadline',
          type: 'textarea',
          validate: validateMaxLen(240),
        },
        {
          name: 'ctaPrimary',
          type: 'group',
          fields: [
            { name: 'enabled', type: 'checkbox', defaultValue: true },
            {
              name: 'label',
              type: 'text',
              defaultValue: 'Enquire Now',
              validate: validateCtaLabel,
            },
            { name: 'link', type: 'text', defaultValue: '/enquire' },
          ],
        },
        {
          name: 'ctaSecondary',
          type: 'group',
          fields: [
            { name: 'enabled', type: 'checkbox', defaultValue: false },
            { name: 'label', type: 'text', validate: validateCtaLabel },
            { name: 'link', type: 'text' },
          ],
        },
        {
          name: 'showStats',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description:
              'If enabled, display 3 quick stat counters below the CTAs.',
          },
        },
        {
          name: 'stats',
          type: 'array',
          maxRows: 3,
          admin: {
            condition: (_data, siblingData) =>
              (siblingData as { showStats?: boolean })?.showStats === true,
          },
          fields: [
            { name: 'label', type: 'text' },
            { name: 'value', type: 'text', required: true },
            {
              name: 'suffix',
              type: 'text',
              admin: { description: "e.g. '+', '%', 'Cr'" },
            },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Appearance',
      admin: { initCollapsed: true },
      fields: [
        { name: 'backgroundImage', type: 'upload', relationTo: 'media' },
        {
          name: 'backgroundOverlay',
          type: 'select',
          defaultValue: 'none',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Dark', value: 'dark' },
            { label: 'Light', value: 'light' },
            { label: 'Gradient Dark', value: 'gradient_dark' },
            { label: 'Gradient Light', value: 'gradient_light' },
          ],
        },
        {
          name: 'alignment',
          type: 'select',
          defaultValue: 'left',
          options: [
            { label: 'Left', value: 'left' },
            { label: 'Center', value: 'center' },
          ],
        },
      ],
    },
  ],
}

export default Hero
