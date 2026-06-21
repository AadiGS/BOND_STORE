import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

/**
 * Embed an interactive calculator. The calculator itself is rendered by the
 * frontend; this block just configures which calculator and its initial state.
 */
export const CalculatorEmbed: Block = {
  slug: 'calculator-embed',
  labels: {
    singular: 'Calculator — Interactive YTM / FD calculator',
    plural: 'Calculators',
  },
  imageURL: previews.calculatorEmbed,
  imageAltText:
    'Calculator embed: form with inputs and a highlighted result row.',
  fields: [
    blockNameField,
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'textarea' },
    {
      name: 'calculatorType',
      type: 'select',
      required: true,
      options: [
        { label: 'YTM', value: 'ytm' },
        { label: 'FD vs Bond', value: 'fd_vs_bond' },
        { label: 'SIP', value: 'sip' },
        { label: 'Lumpsum', value: 'lumpsum' },
        { label: 'Tax Savings (54EC)', value: 'tax_savings_54ec' },
      ],
      admin: {
        description:
          'Embed an interactive calculator. YTM calculator uses the bond-math library; results are indicative only and labeled as such on the frontend.',
      },
    },
    {
      name: 'showDefaults',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'If true, the calculator opens pre-filled with reasonable example numbers.',
      },
    },
  ],
}

export default CalculatorEmbed
