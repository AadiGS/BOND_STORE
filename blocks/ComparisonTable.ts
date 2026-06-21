import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

/**
 * Product-vs-product comparison table. Row labels are attributes ("Yield",
 * "Tenure"); column labels are the products being compared. The first row's
 * column labels become the table headers.
 *
 * Cells:
 *   - Strings with "%" are routed through the indicative safety net.
 *   - Strings starting with "₹" or containing "Rs" render in tabular numerals.
 *   - "Yes" / "No" render as green-check / red-x chips.
 *
 * highlightColumnIndex: zero-based index of the column to tint as the
 * recommended/focus product (column 0 = first product column).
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
      name: 'highlightColumnIndex',
      type: 'number',
      min: 0,
      max: 4,
      admin: {
        description:
          'Index of the column to highlight as recommended/focus. 0 = first product column. Leave empty for no highlight.',
        step: 1,
      },
    },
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
          name: 'icon',
          type: 'text',
          admin: {
            description:
              'Optional Lucide icon name to show next to the row label (e.g. "TrendingUp", "Shield", "Calendar"). Falls back to no icon when blank or unrecognised.',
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
              name: 'columnLogo',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Optional logo shown next to the column header. Square or wordmark works best at small sizes.',
              },
            },
            {
              name: 'cellValue',
              type: 'text',
              required: true,
              admin: {
                description:
                  "The cell content. Use 'indicative' for any rate/yield values. Type 'Yes' or 'No' to render as a colored chip.",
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
    {
      name: 'comparisonDisclaimer',
      type: 'richText',
      admin: {
        description:
          'Optional rich-text disclaimer rendered below the table (e.g. "Returns are indicative based on current YTM and may vary").',
      },
    },
  ],
}

export default ComparisonTable
