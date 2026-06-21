import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

export const FAQAccordion: Block = {
  slug: 'faq-accordion',
  labels: {
    singular: 'FAQ Accordion — Expandable Q&A list',
    plural: 'FAQ Accordions',
  },
  imageURL: previews.faqAccordion,
  imageAltText: 'FAQ accordion: collapsible question/answer rows.',
  fields: [
    blockNameField,
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'textarea' },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'from_collection',
      options: [
        { label: 'From FAQs collection', value: 'from_collection' },
        { label: 'Manual list', value: 'manual' },
      ],
    },
    {
      name: 'faqs',
      type: 'relationship',
      relationTo: 'faqs',
      hasMany: true,
      filterOptions: { isPublished: { equals: true } },
      admin: {
        condition: (_data, siblingData) =>
          (siblingData as { source?: string })?.source === 'from_collection',
      },
    },
    {
      name: 'manualFAQs',
      type: 'array',
      maxRows: 12,
      admin: {
        condition: (_data, siblingData) =>
          (siblingData as { source?: string })?.source === 'manual',
      },
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'richText', required: true },
      ],
    },
    {
      name: 'allowMultipleOpen',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'If true, multiple FAQs can be expanded at once. If false, opening one closes others.',
      },
    },
    {
      name: 'defaultOpen',
      type: 'number',
      defaultValue: 0,
      admin: {
        description:
          'Index (0-based) of FAQ to be open by default. Use -1 for all closed.',
      },
    },
  ],
}

export default FAQAccordion
