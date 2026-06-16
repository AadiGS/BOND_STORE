import type { Field } from 'payload'

/**
 * Every block instance gets an optional internal name for ordering / find-in-page.
 * Not rendered on the frontend.
 */
export const blockNameField: Field = {
  name: 'blockName',
  type: 'text',
  admin: {
    description:
      'Internal label for this block instance. Helps locate the block in long pages.',
  },
}

export const layoutOptions = [
  { label: 'Grid (2 columns)', value: 'grid_2' },
  { label: 'Grid (3 columns)', value: 'grid_3' },
  { label: 'Grid (4 columns)', value: 'grid_4' },
  { label: 'Carousel', value: 'carousel' },
  { label: 'List', value: 'list' },
]
