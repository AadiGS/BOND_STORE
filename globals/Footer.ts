import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { globalRevalidateLayout } from '../lib/audit-hooks'

export const Footer: GlobalConfig = {
  slug: 'footer',
  label: 'Footer',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description: 'Footer columns, legal links, and bottom-bar copyright text.',
  },
  hooks: {
    afterChange: [globalRevalidateLayout('footer')],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Columns',
          description: 'Up to 4 columns of navigation/links.',
          fields: [
            {
              name: 'columns',
              type: 'array',
              maxRows: 4,
              labels: { singular: 'Column', plural: 'Columns' },
              fields: [
                { name: 'heading', type: 'text', required: true },
                {
                  name: 'links',
                  type: 'array',
                  maxRows: 8,
                  labels: { singular: 'Link', plural: 'Links' },
                  fields: [
                    { name: 'label', type: 'text', required: true },
                    { name: 'url', type: 'text', required: true },
                    { name: 'openInNewTab', type: 'checkbox', defaultValue: false },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Legal Links',
          description: 'Compact row of legal/disclosure pages.',
          fields: [
            {
              name: 'legalLinks',
              type: 'array',
              maxRows: 8,
              labels: { singular: 'Legal link', plural: 'Legal links' },
              defaultValue: [
                { label: 'Privacy Policy', url: '/privacy-policy' },
                { label: 'Terms of Use', url: '/terms' },
                { label: 'Disclaimers', url: '/disclaimers' },
                { label: 'Cookie Policy', url: '/cookie-policy' },
                { label: 'Grievance Redressal', url: '/grievance-redressal' },
              ],
              fields: [
                { name: 'label', type: 'text', required: true },
                { name: 'url', type: 'text', required: true },
              ],
            },
          ],
        },
        {
          label: 'Bottom Bar',
          description: 'Copyright row and supplementary text.',
          fields: [
            {
              name: 'copyrightText',
              type: 'textarea',
              defaultValue: '© Satyakii Finadvisors LLP. All rights reserved.',
            },
            { name: 'showSocialIcons', type: 'checkbox', defaultValue: true },
            {
              name: 'additionalText',
              type: 'textarea',
              admin: { description: 'Optional extra disclaimer text below copyright.' },
            },
          ],
        },
      ],
    },
  ],
}

export default Footer
