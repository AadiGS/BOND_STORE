import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { validateMaxLen } from './_validators'

export const SEODefaults: GlobalConfig = {
  slug: 'seo-defaults',
  label: 'SEO Defaults',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description:
      'Default <title>, meta description, Open Graph image, and Organization schema. Per-page SEO overrides these.',
  },
  fields: [
    {
      name: 'defaultTitle',
      type: 'text',
      required: true,
      defaultValue: 'Satyakii Finadvisors LLP — Bonds, Mutual Funds, and Wealth Solutions',
    },
    {
      name: 'titleTemplate',
      type: 'text',
      defaultValue: '%s | Satyakii Finadvisors',
      admin: { description: 'Use %s as placeholder for page title.' },
    },
    {
      name: 'defaultDescription',
      type: 'textarea',
      defaultValue:
        'Registered sub-broker of Prudent Corporate; referral partner for SMC Global and Kedia Capital. Explore listed bonds, mutual funds, and fixed income solutions.',
      validate: validateMaxLen(160),
      admin: { description: 'Hard cap at 160 characters for search snippet.' },
    },
    {
      name: 'defaultOgImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Default Open Graph image. 1200x630px recommended.',
      },
    },
    {
      name: 'organizationSchema',
      type: 'group',
      label: 'Organization Schema (schema.org)',
      admin: {
        description:
          'Emitted as JSON-LD on every page to help search engines render rich results.',
      },
      fields: [
        { name: 'legalName', type: 'text', defaultValue: 'Satyakii Finadvisors LLP' },
        { name: 'foundingYear', type: 'number', defaultValue: 2005 },
        { name: 'logoUrl', type: 'upload', relationTo: 'media' },
        {
          name: 'sameAs',
          type: 'array',
          labels: { singular: 'Profile link', plural: 'Profile links' },
          admin: {
            description:
              'External profile URLs (LinkedIn, Twitter, etc.) — used by schema.org sameAs.',
          },
          fields: [{ name: 'url', type: 'text', required: true }],
        },
      ],
    },
  ],
}

export default SEODefaults
