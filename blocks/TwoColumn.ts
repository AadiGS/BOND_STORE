import type { Block, Field } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

const columnFields: Field[] = [
  {
    name: 'type',
    type: 'select',
    required: true,
    defaultValue: 'text',
    options: [
      { label: 'Text', value: 'text' },
      { label: 'Image', value: 'image' },
    ],
  },
  {
    name: 'text',
    type: 'richText',
    admin: {
      condition: (_data, siblingData) =>
        (siblingData as { type?: string })?.type === 'text',
    },
  },
  {
    name: 'image',
    type: 'upload',
    relationTo: 'media',
    admin: {
      condition: (_data, siblingData) =>
        (siblingData as { type?: string })?.type === 'image',
    },
  },
  {
    name: 'imageCaption',
    type: 'text',
    admin: {
      condition: (_data, siblingData) =>
        (siblingData as { type?: string })?.type === 'image',
    },
  },
]

export const TwoColumn: Block = {
  slug: 'two-column',
  labels: {
    singular: 'Two-Column — Image + text side by side',
    plural: 'Two-Column Blocks',
  },
  imageURL: previews.twoColumn,
  imageAltText: 'Two-column layout: side-by-side text and/or image columns.',
  fields: [
    blockNameField,
    { name: 'leftContent', type: 'group', fields: columnFields },
    { name: 'rightContent', type: 'group', fields: columnFields },
    {
      name: 'columnRatio',
      type: 'select',
      defaultValue: '50_50',
      options: [
        { label: '50 / 50', value: '50_50' },
        { label: '60 / 40', value: '60_40' },
        { label: '40 / 60', value: '40_60' },
        { label: '70 / 30', value: '70_30' },
        { label: '30 / 70', value: '30_70' },
      ],
    },
    {
      name: 'verticalAlignment',
      type: 'select',
      defaultValue: 'top',
      options: [
        { label: 'Top', value: 'top' },
        { label: 'Center', value: 'center' },
        { label: 'Bottom', value: 'bottom' },
      ],
    },
  ],
}

export default TwoColumn
