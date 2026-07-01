/**
 * SecureMedia — uploads that contain PII or other sensitive data and must
 * NEVER be served to unauthenticated requests.
 *
 * Storage:
 *   staticDir resolves to <project>/private-uploads/secure/. This sits OUTSIDE
 *   /public so Next.js's static file serving cannot expose files here under
 *   /uploads/<filename>. The only way to download a file in this collection
 *   is via /api/secure-media/file/<filename>, which is custom-handled and
 *   enforces auth + role + audit logging (see app/(payload)/api/secure-media/
 *   file/[filename]/route.ts).
 *
 * Use cases:
 *   - Invoice PDFs (documentType='invoice', linked to relatedInvoice)
 *   - Letterheads (documentType='letterhead')
 *   - Other customer documents (documentType='customer_document')
 *
 * NOT for use cases:
 *   - Public site imagery (logos, hero backgrounds, product photos) — use
 *     the regular Media collection.
 *
 * Access:
 *   read / create / update gated to super_admin + sales — the same roles
 *   that can already see Customers + Invoices.
 *   delete: super_admin only.
 */

import path from 'path'
import { fileURLToPath } from 'url'

import type { CollectionConfig } from 'payload'

import {
  canAccessSecureFiles,
  superAdminOnly,
} from '../access'
import { hiddenUnlessSales } from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks(
  'secure-media',
  (doc) => (doc?.filename as string) || (doc?.alt as string) || 'Secure file',
)

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export const SecureMedia: CollectionConfig = {
  slug: 'secure-media',
  labels: { singular: 'Secure file', plural: 'Secure files' },
  access: {
    read: canAccessSecureFiles,
    create: canAccessSecureFiles,
    update: canAccessSecureFiles,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessSales,
    useAsTitle: 'filename',
    defaultColumns: [
      'filename',
      'documentType',
      'relatedInvoice',
      'relatedCustomer',
      'createdAt',
    ],
    group: 'CRM',
    description:
      'Sensitive uploads (invoice PDFs, letterheads, customer documents). NEVER served publicly — accessed only via the authenticated /api/secure-media/file/* route. Storage path: private-uploads/secure/.',
  },
  upload: {
    staticDir: path.resolve(dirname, '../private-uploads/secure'),
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    // No imageSizes: we deliberately do not generate resized variants for
    // secure files. Variants would multiply the number of files on disk and
    // each one would need the same access check.
    disableLocalStorage: false,
  },
  hooks: {
    afterChange: [audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      admin: {
        description:
          'Internal label for this file. NOT a public alt-text — these files are not publicly rendered.',
      },
    },
    {
      name: 'documentType',
      type: 'select',
      required: true,
      defaultValue: 'internal_other',
      options: [
        { label: 'Invoice PDF', value: 'invoice' },
        { label: 'Letterhead', value: 'letterhead' },
        { label: 'Customer document', value: 'customer_document' },
        { label: 'Internal / other', value: 'internal_other' },
      ],
      index: true,
      admin: {
        description:
          'Classifier — used by the migration script and audit log to identify intent.',
      },
    },
    {
      name: 'relatedCustomer',
      type: 'relationship',
      relationTo: 'customers',
      hasMany: false,
      admin: {
        description:
          'Backref to the Customer this file belongs to, when applicable.',
      },
    },
    {
      name: 'relatedInvoice',
      type: 'relationship',
      relationTo: 'invoices',
      hasMany: false,
      admin: {
        description:
          'Backref to the Invoice this file was generated for, when applicable.',
      },
    },
  ],
}

export default SecureMedia
