import type {
  CollectionBeforeChangeHook,
  CollectionConfig,
  FieldHook,
  Where,
} from 'payload'

import {
  canEditContent,
  hiddenUnlessContent,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks('team', undefined, {
  // Team members render as authors on insights + on About page.
  afterChange: () => ({ layout: true as const }),
  afterDelete: () => ({ layout: true as const }),
})
import { validateMaxLen, validateRequiredEmail } from '../globals/_validators'
import { slugify } from '../lib/slugify'

const slugifyFromName: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const name = (siblingData as { name?: string } | undefined)?.name
  if (typeof name === 'string' && name.length > 0) return slugify(name)
  return value
}

const ensureSinglePrimaryContact: CollectionBeforeChangeHook = async ({
  data,
  req,
  originalDoc,
}) => {
  if (data?.isPrimaryContact !== true) return data

  const whereClauses: Where[] = [{ isPrimaryContact: { equals: true } }]
  if (originalDoc?.id) {
    whereClauses.push({ id: { not_equals: originalDoc.id } })
  }

  const existing = await req.payload.find({
    collection: 'team',
    where: { and: whereClauses },
    limit: 100,
    depth: 0,
  })

  await Promise.all(
    existing.docs.map((doc) =>
      req.payload.update({
        collection: 'team',
        id: doc.id,
        data: { isPrimaryContact: false },
        overrideAccess: true,
      }),
    ),
  )

  return data
}

export const Team: CollectionConfig = {
  slug: 'team',
  labels: { singular: 'Team member', plural: 'Team' },
  access: {
    read: readPublic,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'name',
    defaultColumns: ['name', 'designation', 'isPrimaryContact', 'sortOrder'],
    listSearchableFields: ['name', 'designation'],
    description:
      'Team page entries and the "Authorised Partner" disclosure shown on bond/MF detail pages.',
  },
  hooks: {
    beforeChange: [ensureSinglePrimaryContact],
    afterChange: [audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeChange: [slugifyFromName] },
      admin: {
        description: 'Auto-generated from name on save; you can override.',
      },
    },
    {
      name: 'designation',
      type: 'text',
      required: true,
      admin: {
        description:
          "e.g. 'Authorised Partner', 'Chartered Portfolio Manager'. Only use designations the person actually holds.",
      },
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'email',
      type: 'text',
      validate: validateRequiredEmail,
    },
    { name: 'phone', type: 'text' },
    {
      name: 'linkedinUrl',
      type: 'text',
      label: 'LinkedIn URL',
    },
    {
      name: 'whatsappNumber',
      type: 'text',
      admin: {
        description:
          'Format: 919820176774 (country code + 10 digits, no plus or spaces).',
      },
    },
    {
      name: 'bio',
      type: 'textarea',
      validate: validateMaxLen(500),
      admin: { description: 'Hard cap at 500 characters.' },
    },
    {
      name: 'certifications',
      type: 'array',
      maxRows: 10,
      labels: { singular: 'Certification', plural: 'Certifications' },
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          admin: {
            description: "e.g. 'NISM-Series-V-A: Mutual Fund Distributors'",
          },
        },
        {
          name: 'issuingBody',
          type: 'text',
          admin: { description: "e.g. 'NISM', 'AMFI', 'CFP Board'" },
        },
        { name: 'certificateNumber', type: 'text' },
      ],
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 100,
      admin: { description: 'Lower numbers appear first on the Team page.' },
    },
    {
      name: 'showOnTeamPage',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      name: 'isPrimaryContact',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Show on contact page, lead form notifications, and bond detail page footer disclosure. Only one team member can hold this at a time — saving with this checked will silently unset it on others.',
      },
    },
  ],
}

export default Team
