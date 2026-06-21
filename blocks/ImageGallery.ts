import type { Block } from 'payload'

import { previews } from './_previews'
import { blockNameField } from './_shared'

export const ImageGallery: Block = {
  slug: 'image-gallery',
  labels: {
    singular: 'Image Gallery — Photo grid with lightbox',
    plural: 'Image Galleries',
  },
  imageURL: previews.imageGallery,
  imageAltText:
    'Image gallery: 2- or 3-column grid of image thumbnails.',
  fields: [
    blockNameField,
    { name: 'headline', type: 'text' },
    {
      name: 'images',
      type: 'array',
      minRows: 1,
      maxRows: 16,
      labels: { singular: 'Image', plural: 'Images' },
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'caption', type: 'text' },
        {
          name: 'alt',
          type: 'text',
          required: true,
          admin: { description: 'Required for accessibility.' },
        },
      ],
    },
    {
      name: 'layout',
      type: 'select',
      defaultValue: 'grid_3',
      options: [
        { label: 'Grid (2 columns)', value: 'grid_2' },
        { label: 'Grid (3 columns)', value: 'grid_3' },
        { label: 'Grid (4 columns)', value: 'grid_4' },
        { label: 'Masonry', value: 'masonry' },
      ],
    },
  ],
}

export default ImageGallery
