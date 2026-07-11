import type {
  CollectionAfterChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  FieldHook,
} from 'payload'

import {
  canEditProducts,
  hiddenUnlessProducts,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks('issuers', undefined, {
  // Issuer name change cascades to every bond's cached issuer name on the
  // listing + detail pages. Broad invalidation of /bonds + '/'.
  afterChange: () => ({ paths: ['/bonds', '/'] }),
  afterDelete: () => ({ paths: ['/bonds', '/'] }),
})
import { validateMaxLen } from '../globals/_validators'
import { logger } from '../lib/logger'
import { slugify } from '../lib/slugify'
import { truncateAtWord } from '../lib/text-utils'

const humanizeIssuerType = (t?: string): string => {
  switch (t) {
    case 'corporate':
      return 'Corporate'
    case 'psu':
      return 'PSU'
    case 'government':
      return 'Government'
    case 'nbfc':
      return 'NBFC'
    case 'bank':
      return 'Bank'
    case 'housing_finance':
      return 'Housing Finance'
    case 'msme':
      return 'MSME'
    default:
      return ''
  }
}

type IssuerData = Record<string, unknown> & {
  name?: string
  issuerType?: string
  sector?: string
  metaTitle?: string
  metaDescription?: string
}

const generateIssuerSEO: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data
  const d = data as IssuerData
  if (!d.name) return d
  const typeHuman = humanizeIssuerType(d.issuerType)
  if (!d.metaTitle) {
    const full = typeHuman
      ? `${d.name} – ${typeHuman} Issuer Profile & Bonds`
      : `${d.name} – Issuer Profile & Bonds`
    d.metaTitle = full.length <= 60 ? full : truncateAtWord(`${d.name} – Issuer Profile`, 60)
  }
  if (!d.metaDescription) {
    const sectorPart = d.sector ? ` in the ${d.sector} sector` : ''
    const typePart = typeHuman ? ` a ${typeHuman}` : ''
    const full = typePart
      ? `Explore ${d.name},${typePart}${sectorPart}. View credit rating, financial highlights, and current bond offerings.`
      : `Explore ${d.name}${sectorPart ? ',' + sectorPart : ''}. View credit rating, financial highlights, and current bond offerings.`
    if (full.length <= 160) {
      d.metaDescription = full
    } else {
      const trimmed = `Explore ${d.name}${sectorPart}. View credit rating and current bonds.`
      d.metaDescription = trimmed.length <= 160 ? trimmed : truncateAtWord(trimmed, 160)
    }
  }
  return d
}

const slugifyFromName: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const name = (siblingData as { name?: string } | undefined)?.name
  if (typeof name === 'string' && name.length > 0) return slugify(name)
  return value
}

const propagateNameToBondCache: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
  operation,
}) => {
  if (operation !== 'update') return doc

  const newName = (doc as { name?: string }).name
  const oldName = (previousDoc as { name?: string } | undefined)?.name
  if (!newName || newName === oldName) return doc

  const issuerId = (doc as { id?: string | number }).id
  if (issuerId === undefined) return doc

  try {
    const bonds = await req.payload.find({
      collection: 'bonds',
      where: { issuer: { equals: issuerId } },
      limit: 1000,
      depth: 0,
    })

    await Promise.all(
      bonds.docs.map((bond) =>
        req.payload.update({
          collection: 'bonds',
          id: bond.id,
          data: { issuerNameCached: newName },
          overrideAccess: true,
        }),
      ),
    )

    logger.info(
      { issuerId, oldName, newName, bondsUpdated: bonds.docs.length },
      'Issuer renamed; propagated to bond name cache.',
    )
  } catch (err) {
    logger.warn(
      { err, issuerId, newName },
      'Failed to propagate issuer rename to bond cache.',
    )
  }

  return doc
}

/**
 * Prevent deletion when bonds or other issuers still reference this issuer.
 * Without this guard Postgres throws a FK-constraint error that Payload
 * surfaces as the unhelpful "An unknown error has occurred" toast.
 */
const blockDeleteWhenReferenced: CollectionBeforeDeleteHook = async ({
  id,
  req,
}) => {
  // Check for bonds that reference this issuer
  const bonds = await req.payload.find({
    collection: 'bonds',
    where: { issuer: { equals: id } },
    limit: 0, // we only need totalDocs
    depth: 0,
  })

  if (bonds.totalDocs > 0) {
    throw new Error(
      `Cannot delete this issuer — ${bonds.totalDocs} bond${bonds.totalDocs === 1 ? '' : 's'} still reference${bonds.totalDocs === 1 ? 's' : ''} it. ` +
      'Re-assign or delete those bonds first.',
    )
  }

  // Check for other issuers that reference this one via groupCompany
  const children = await req.payload.find({
    collection: 'issuers',
    where: { groupCompany: { equals: id } },
    limit: 0,
    depth: 0,
  })

  if (children.totalDocs > 0) {
    throw new Error(
      `Cannot delete this issuer — ${children.totalDocs} other issuer${children.totalDocs === 1 ? '' : 's'} reference${children.totalDocs === 1 ? 's' : ''} it as a group company. ` +
      'Remove those references first.',
    )
  }
}

const issuerTypeOptions = [
  { label: 'Corporate', value: 'corporate' },
  { label: 'PSU', value: 'psu' },
  { label: 'Government', value: 'government' },
  { label: 'NBFC', value: 'nbfc' },
  { label: 'Bank', value: 'bank' },
  { label: 'Housing Finance', value: 'housing_finance' },
  { label: 'MSME', value: 'msme' },
]

export const Issuers: CollectionConfig = {
  slug: 'issuers',
  labels: { singular: 'Issuer', plural: 'Issuers' },
  access: {
    read: readPublic,
    create: canEditProducts,
    update: canEditProducts,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessProducts,
    useAsTitle: 'name',
    defaultColumns: ['name', 'issuerType', 'creditRatingDefault', 'isActive'],
    listSearchableFields: ['name', 'shortName', 'slug'],
    group: 'Catalog',
    description:
      'Master list of bond issuers. Each issuer can be referenced by many bond series.',
  },
  hooks: {
    beforeValidate: [generateIssuerSEO],
    beforeDelete: [blockDeleteWhenReferenced],
    afterChange: [propagateNameToBondCache, audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: "Legal name. e.g. 'Muthoot Finance Ltd'" },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeChange: [slugifyFromName] },
      admin: { description: 'Auto-generated from name on save; you can override.' },
    },
    {
      name: 'shortName',
      type: 'text',
      admin: { description: "Display abbreviation. e.g. 'Muthoot'" },
    },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    {
      name: 'issuerType',
      type: 'select',
      required: true,
      options: issuerTypeOptions,
    },
    {
      name: 'sector',
      type: 'text',
      admin: { description: "e.g. 'Gold loans', 'Power infrastructure'" },
    },
    { name: 'website', type: 'text' },
    { name: 'foundedYear', type: 'number' },
    {
      name: 'headquarters',
      type: 'text',
      admin: { description: "City, state. e.g. 'Kochi, Kerala'" },
    },
    {
      name: 'overview',
      type: 'richText',
      admin: {
        description:
          "Default 'About the Issuer' content used on bond detail pages. Bond-specific overrides on the bond itself take precedence.",
      },
    },
    {
      name: 'creditRatingDefault',
      type: 'text',
      admin: {
        description:
          'Most recent issuer-level credit rating. Bond-level rating on each bond overrides this for display.',
      },
    },
    {
      name: 'financialHighlights',
      type: 'array',
      maxRows: 8,
      labels: { singular: 'Highlight', plural: 'Financial highlights' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
        { name: 'asOf', type: 'date' },
      ],
    },
    {
      name: 'groupCompany',
      type: 'relationship',
      relationTo: 'issuers',
      hasMany: false,
      admin: {
        description: 'Parent or group entity if applicable. Self-relationship.',
      },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'Inactive issuers are hidden from bond create dropdowns but existing bonds remain unaffected.',
      },
    },
    {
      name: 'metaTitle',
      type: 'text',
      validate: validateMaxLen(60),
      admin: { description: 'Auto-generated. Override if needed. Hard cap 60 chars.' },
    },
    {
      name: 'metaDescription',
      type: 'textarea',
      validate: validateMaxLen(160),
      admin: { description: 'Auto-generated. Override if needed. Hard cap 160 chars.' },
    },
  ],
}

export default Issuers
