import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

export const LogoStrip: Block = {
  slug: 'logo-strip',
  labels: {
    singular: 'Logo Strip — Logo grid (issuers, AMCs, partners)',
    plural: 'Logo Strips',
  },
  imageURL: previews.logoStrip,
  imageAltText: 'Logo strip: horizontal row of partner / client logos.',
  fields: [
    blockNameField,
    {
      name: 'headline',
      type: 'text',
      admin: {
        description: "Optional caption above the logos e.g. 'Trusted Partners'.",
      },
    },
    {
      name: 'logos',
      type: 'array',
      minRows: 1,
      maxRows: 20,
      labels: { singular: 'Logo', plural: 'Logos' },
      fields: [
        { name: 'logo', type: 'upload', relationTo: 'media', required: true },
        { name: 'alt', type: 'text', required: true },
        { name: 'link', type: 'text' },
      ],
    },
    {
      name: 'displayStyle',
      type: 'select',
      defaultValue: 'static',
      options: [
        { label: 'Static', value: 'static' },
        { label: 'Marquee (auto-scrolling)', value: 'marquee' },
      ],
      admin: { description: 'Marquee = auto-scrolling.' },
    },
    { name: 'grayscale', type: 'checkbox', defaultValue: false },
  ],
}

export default LogoStrip
