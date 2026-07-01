import path from 'path'
import { fileURLToPath } from 'url'

import type { CollectionConfig } from 'payload'

import {
  canEditContent,
  hiddenUnlessContent,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks(
  'media',
  (doc) => (doc?.filename as string) || (doc?.alt as string),
  {
    // Media is referenced from anywhere — hero backgrounds, cover images,
    // logos, AMC/issuer logos. Broad invalidation.
    afterChange: () => ({ layout: true as const }),
    afterDelete: () => ({ layout: true as const }),
  },
)

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Media item', plural: 'Media' },
  access: {
    read: readPublic,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'mimeType', 'filesize'],
    description:
      'PUBLIC files only — logos, hero images, product photos, blog covers, marketing PDFs. Anything uploaded here is served at /uploads/<filename> WITHOUT authentication. Do NOT upload invoices, customer documents, scanned KYC, or anything else containing PII — use the "Secure files" collection (CRM group) for those.',
  },
  upload: {
    staticDir: path.resolve(dirname, '../public/uploads'),
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/svg+xml',
      'application/pdf',
    ],
    imageSizes: [
      { name: 'thumbnail', width: 200, height: 200, position: 'centre' },
      { name: 'card', width: 600, height: 400, position: 'centre' },
      { name: 'hero', width: 1600, height: 900, position: 'centre' },
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
  },
  hooks: {
    afterChange: [audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      admin: { description: 'Required for accessibility and SEO.' },
    },
    {
      name: 'caption',
      type: 'text',
    },
    {
      name: 'credit',
      type: 'text',
      admin: { description: 'Photographer / source credit if applicable.' },
    },
  ],
}

export default Media
