import type { Block, Field } from 'payload'

import { validateCtaLabel, validateHexColor } from '../globals/_validators'
import { previews } from './_previews'
import { blockNameField } from './_shared'

const ctaGroupFields = (defaultStyle: 'solid' | 'outline'): Field[] => [
  { name: 'enabled', type: 'checkbox', defaultValue: defaultStyle === 'solid' },
  {
    name: 'label',
    type: 'text',
    defaultValue: 'Enquire Now',
    validate: validateCtaLabel,
  },
  { name: 'link', type: 'text', defaultValue: '/enquire' },
  {
    name: 'style',
    type: 'select',
    defaultValue: defaultStyle,
    options: [
      { label: 'Solid', value: 'solid' },
      { label: 'Outline', value: 'outline' },
    ],
  },
]

export const CTABanner: Block = {
  slug: 'cta-banner',
  labels: {
    singular: 'CTA Banner — Full-width call to action',
    plural: 'CTA Banners',
  },
  imageURL: previews.ctaBanner,
  imageAltText:
    'CTA banner: dark callout with centered headline and prominent button.',
  fields: [
    blockNameField,
    {
      type: 'collapsible',
      label: 'Content',
      fields: [
        { name: 'headline', type: 'text', required: true },
        { name: 'subheadline', type: 'textarea' },
        { name: 'ctaPrimary', type: 'group', fields: ctaGroupFields('solid') },
        { name: 'ctaSecondary', type: 'group', fields: ctaGroupFields('outline') },
      ],
    },
    {
      type: 'collapsible',
      label: 'Appearance',
      admin: { initCollapsed: true },
      fields: [
        { name: 'backgroundImage', type: 'upload', relationTo: 'media' },
        {
          name: 'backgroundColor',
          type: 'text',
          validate: validateHexColor,
          admin: { description: 'Optional hex color e.g. #1A2B6D' },
        },
        {
          name: 'textColor',
          type: 'select',
          defaultValue: 'light',
          options: [
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
          ],
        },
        {
          name: 'alignment',
          type: 'select',
          defaultValue: 'center',
          options: [
            { label: 'Left', value: 'left' },
            { label: 'Center', value: 'center' },
            { label: 'Right', value: 'right' },
          ],
        },
      ],
    },
  ],
}

export default CTABanner
