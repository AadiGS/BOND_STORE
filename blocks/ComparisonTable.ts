import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

/**
 * Product-vs-product comparison table. Row labels are attributes ("Yield",
 * "Tenure"); column labels are the products being compared. The first row's
 * column labels become the table headers.
 */
export const ComparisonTable: Block = {
  slug: 'comparison-table',
  labels: {
    singular: 'Comparison Table — Side-by-side comparison',
    plural: 'Comparison Tables',
  },
  imageURL: previews.comparisonTable,
  imageAltText:
    'Comparison table: gridded attribute-vs-product matrix with header row.',
  fields: [
    blockNameField,
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'textarea' },
    {
      name: 'rows',
      type: 'array',
      minRows: 1,
      maxRows: 20,
      labels: { singular: 'Row', plural: 'Rows' },
      admin: {
        description:
          "Build a comparison table for products or concepts (e.g. Bonds vs FDs). Use 'indicative' for any rate or yield values. Rows are flexible; columns are fixed at table creation.",
      },
      fields: [
        {
          name: 'rowLabel',
          type: 'text',
          required: true,
          admin: {
            description:
              "Left-most column label e.g. 'Yield', 'Tenure', 'Tax Status'.",
          },
        },
        {
          name: 'values',
          type: 'array',
          minRows: 1,
          maxRows: 5,
          labels: { singular: 'Value', plural: 'Values' },
          fields: [
            {
              name: 'columnLabel',
              type: 'text',
              required: true,
              admin: {
                description:
                  "e.g. 'Corporate Bond', 'Bank FD', 'Mutual Fund'.",
              },
            },
            {
              name: 'cellValue',
              type: 'text',
              required: true,
              admin: {
                description:
                  "The cell content. Use 'indicative' for any rate/yield values.",
              },
            },
            {
              name: 'isHighlight',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description: 'If true, this cell renders highlighted/bolded.',
              },
            },
          ],
        },
      ],
    },
  ],
}

export default ComparisonTable
