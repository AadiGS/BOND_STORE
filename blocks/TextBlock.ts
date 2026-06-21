import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

export const TextBlock: Block = {
  slug: 'text-block',
  labels: {
    singular: 'Text Block — Rich text section',
    plural: 'Text Blocks',
  },
  imageURL: previews.textBlock,
  imageAltText: 'Text block: rich-text paragraphs.',
  fields: [
    blockNameField,
    { name: 'content', type: 'richText', required: true },
    {
      name: 'width',
      type: 'select',
      defaultValue: 'medium',
      options: [
        { label: 'Narrow (~640px)', value: 'narrow' },
        { label: 'Medium (~960px)', value: 'medium' },
        { label: 'Wide (full container)', value: 'wide' },
      ],
      admin: {
        description:
          'narrow = ~640px max width, medium = ~960px, wide = full container.',
      },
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
}

export default TextBlock
