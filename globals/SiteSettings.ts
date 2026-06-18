import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description:
      'Feature flags that control which public catalog routes are exposed. Schemas and admin remain unchanged — drafts can be authored before going live.',
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Catalog Visibility',
          fields: [
            {
              name: 'mutualFundsListingEnabled',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  "When on: /mutual-funds shows the listing of mutual fund schemes from the Mutual Funds collection. When off: /mutual-funds shows a marketing landing page from the Pages collection with slug 'mutual-funds'.",
              },
            },
            {
              name: 'otherProductsListingEnabled',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  "When on: /products shows the listing of other products. When off: /products shows the marketing landing page from Pages with slug 'more-products'.",
              },
            },
            {
              name: 'preIPOPageEnabled',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  "When on: /pre-ipo renders the marketing page from Pages with slug 'pre-ipo'. When off: 404.",
              },
            },
            {
              name: 'featuredBlocksRenderMF',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Allow Featured By Tag / Featured By ID blocks on the homepage and other pages to render Mutual Fund cards. When off, MF cards are filtered out of those blocks at render time.',
              },
            },
            {
              name: 'featuredBlocksRenderOtherProducts',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Same as above but for Other Products cards in Featured blocks.',
              },
            },
          ],
        },
        {
          label: 'Navigation',
          description:
            'Nav links live in the Header global. These flags are informational and intended to remind you to keep the two in sync when you flip catalog visibility.',
          fields: [
            {
              name: 'showMutualFundsInNav',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  "When on: a 'Mutual Funds' link should exist in the header. The actual link comes from the Header global — edit there if you want it removed.",
              },
            },
            {
              name: 'showPreIPOInNav',
              type: 'checkbox',
              defaultValue: true,
            },
            {
              name: 'showMoreProductsInNav',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  "When on: an 'Other Products' or 'More Products' link should exist in the header nav.",
              },
            },
            {
              name: 'moreProductsNavLabel',
              type: 'text',
              defaultValue: 'Other Products',
              admin: {
                description:
                  'Display label admins typically use for the Other Products nav item in the Header global.',
              },
            },
          ],
        },
      ],
    },
  ],
}

export default SiteSettings
