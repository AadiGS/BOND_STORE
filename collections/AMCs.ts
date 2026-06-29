import type {
  CollectionAfterChangeHook,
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

const audit = createAuditHooks('amcs', undefined, {
  // AMC name change cascades to MF schemes. Broad invalidation.
  afterChange: () => ({ paths: ['/mutual-funds', '/'] }),
  afterDelete: () => ({ paths: ['/mutual-funds', '/'] }),
})
import { validateMaxLen } from '../globals/_validators'
import { logger } from '../lib/logger'
import { slugify } from '../lib/slugify'
import { truncateAtWord } from '../lib/text-utils'

const slugifyFromName: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const name = (siblingData as { name?: string } | undefined)?.name
  if (typeof name === 'string' && name.length > 0) return slugify(name)
  return value
}

type AMCData = Record<string, unknown> & {
  name?: string
  foundedYear?: number
  headquarters?: string
  metaTitle?: string
  metaDescription?: string
}

const generateAMCSEO: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data
  const d = data as AMCData
  if (!d.name) return d
  if (!d.metaTitle) {
    const full = `${d.name} – AMC Profile, Funds & Performance`
    d.metaTitle = full.length <= 60 ? full : truncateAtWord(`${d.name} – AMC Profile`, 60)
  }
  if (!d.metaDescription) {
    const founded = d.foundedYear ? `${d.foundedYear}` : 'in India'
    const hq = d.headquarters ? `, headquartered in ${d.headquarters}` : ''
    const full = `Explore ${d.name}, established ${founded}${hq}. Browse mutual fund schemes, AUM, performance history, and key information.`
    if (full.length <= 160) {
      d.metaDescription = full
    } else {
      const trimmed = `Explore ${d.name}. Browse mutual fund schemes, AUM, and performance history.`
      d.metaDescription = trimmed.length <= 160 ? trimmed : truncateAtWord(trimmed, 160)
    }
  }
  return d
}

const propagateNameToMfCache: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
  operation,
}) => {
  if (operation !== 'update') return doc
  const newName = (doc as { name?: string }).name
  const oldName = (previousDoc as { name?: string } | undefined)?.name
  if (!newName || newName === oldName) return doc

  const amcId = (doc as { id?: string | number }).id
  if (amcId === undefined) return doc

  try {
    const mfs = await req.payload.find({
      collection: 'mutual-funds',
      where: { amc: { equals: amcId } },
      limit: 1000,
      depth: 0,
    })
    await Promise.all(
      mfs.docs.map((mf) =>
        req.payload.update({
          collection: 'mutual-funds',
          id: mf.id,
          data: { amcNameCached: newName },
          overrideAccess: true,
        }),
      ),
    )
    logger.info(
      { amcId, oldName, newName, mfsUpdated: mfs.docs.length },
      'AMC renamed; propagated to MF name cache.',
    )
  } catch (err) {
    logger.warn(
      { err, amcId, newName },
      'Failed to propagate AMC rename to MF cache.',
    )
  }
  return doc
}

export const AMCs: CollectionConfig = {
  slug: 'amcs',
  labels: { singular: 'AMC', plural: 'AMCs' },
  access: {
    read: readPublic,
    create: canEditProducts,
    update: canEditProducts,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessProducts,
    useAsTitle: 'name',
    defaultColumns: ['name', 'totalAUM', 'numberOfSchemes', 'isActive'],
    listSearchableFields: ['name', 'shortName', 'slug'],
    group: 'Catalog',
    description:
      'Master list of Asset Management Companies. Mutual fund schemes reference an AMC here. Distributor ARN lives in the Compliance global — do not duplicate it on AMC records.',
  },
  hooks: {
    beforeValidate: [generateAMCSEO],
    afterChange: [propagateNameToMfCache, audit.afterChange],
    afterDelete: [audit.afterDelete],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: {
        description: "Legal name. e.g. 'HDFC Asset Management Company Ltd'",
      },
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
      admin: { description: "Display abbreviation. e.g. 'HDFC AMC'" },
    },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'foundedYear', type: 'number' },
    { name: 'headquarters', type: 'text' },
    { name: 'ceoName', type: 'text', label: 'CEO Name' },
    {
      name: 'totalAUM',
      label: 'Total AUM (INR Cr)',
      type: 'number',
      admin: {
        description:
          'Total AUM across all schemes in INR Crore. Indicative, as of stated date.',
      },
    },
    { name: 'totalAUMAsOf', label: 'Total AUM as of', type: 'date' },
    { name: 'numberOfSchemes', type: 'number' },
    { name: 'website', type: 'text' },
    {
      name: 'amfiRegistrationNumber',
      label: 'AMFI Registration Number (AMC)',
      type: 'text',
      admin: {
        description:
          "AMC's own AMFI registration. Distinct from the distributor ARN (which lives in the Compliance global).",
      },
    },
    { name: 'overview', type: 'richText' },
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
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'Inactive AMCs are hidden from MF create dropdowns; existing MFs are unaffected.',
      },
    },
  ],
}

export default AMCs
