import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { validateRequiredEmail } from './_validators'

export const Brand: GlobalConfig = {
  slug: 'brand',
  label: 'Brand',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description:
      'Site identity: name, tagline, logos, primary contact channels and social links.',
  },
  fields: [
    {
      name: 'siteName',
      type: 'text',
      required: true,
      defaultValue: 'Satyakii Finadvisors LLP',
    },
    {
      name: 'tagline',
      type: 'text',
      defaultValue: 'Our Target is Your Financial Success',
    },
    {
      name: 'logoLight',
      label: 'Logo (light backgrounds)',
      type: 'text',
      admin: {
        description:
          'Will be upgraded to upload field after Media collection is added in Phase 3.',
      },
    },
    {
      name: 'logoDark',
      label: 'Logo (dark backgrounds)',
      type: 'text',
      admin: {
        description:
          'Will be upgraded to upload field after Media collection is added in Phase 3.',
      },
    },
    {
      name: 'favicon',
      type: 'text',
      admin: {
        description:
          'Will be upgraded to upload field after Media collection is added in Phase 3.',
      },
    },
    {
      name: 'contactEmail',
      type: 'text',
      required: true,
      validate: validateRequiredEmail,
    },
    {
      name: 'contactPhone',
      type: 'text',
      required: true,
    },
    {
      name: 'whatsappNumber',
      type: 'text',
      admin: {
        description:
          'Used for Click-to-Chat link. Format: 919820176774 (country code + 10 digits, no plus or spaces).',
      },
    },
    {
      name: 'officeAddress',
      type: 'textarea',
      required: true,
    },
    {
      name: 'socialLinks',
      type: 'group',
      label: 'Social Links',
      fields: [
        { name: 'linkedin', type: 'text' },
        { name: 'twitter', type: 'text', label: 'Twitter / X' },
        { name: 'instagram', type: 'text' },
        { name: 'facebook', type: 'text' },
        { name: 'youtube', type: 'text' },
      ],
    },
  ],
}

export default Brand
