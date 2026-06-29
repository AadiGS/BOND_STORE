import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  Field,
  FieldHook,
} from 'payload'

import {
  canEditProducts,
  hiddenUnlessProducts,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks(
  'other-products',
  (doc) => (doc?.title as string) || (doc?.slug as string),
  {
    afterChange: (doc) => ({
      paths: [
        doc?.slug ? `/products/${doc.slug}` : null,
        '/products',
        '/',
      ].filter((p): p is string => Boolean(p)),
    }),
    afterDelete: () => ({ paths: ['/products', '/'] }),
  },
)
import { validateCtaLabel, validateMaxLen } from '../globals/_validators'
import { logger } from '../lib/logger'
import { slugify } from '../lib/slugify'
import { truncateAtWord } from '../lib/text-utils'

const slugifyFromTitle: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const title = (siblingData as { title?: string } | undefined)?.title
  if (typeof title === 'string' && title.length > 0) return slugify(title)
  return value
}

const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  fixed_deposit: 'Fixed Deposit',
  pre_ipo_equity: 'Pre-IPO Equity',
  life_insurance: 'Life Insurance',
  general_insurance: 'General Insurance',
  health_insurance: 'Health Insurance',
  loan_personal: 'Personal Loan',
  loan_home: 'Home Loan',
  loan_mortgage: 'Mortgage Loan',
  loan_business: 'Business Loan',
  estate_planning: 'Estate Planning',
  pms: 'PMS',
  aif: 'AIF',
  other: 'Other Product',
}

const MANDATORY_IMPORTANT_NOTE_CATEGORIES = new Set([
  'life_insurance',
  'general_insurance',
  'health_insurance',
  'fixed_deposit',
])

const humanizeProductCategory = (c?: string): string =>
  c ? PRODUCT_CATEGORY_LABELS[c] ?? '' : ''

const validateImportantNotes = (
  value: unknown,
  { data }: { data?: { productCategory?: string } },
): string | true => {
  const cat = data?.productCategory
  if (cat && MANDATORY_IMPORTANT_NOTE_CATEGORIES.has(cat)) {
    if (!Array.isArray(value) || value.length === 0) {
      return 'At least one important note is required for this product category (insurance / fixed deposit).'
    }
  }
  return true
}

type OPData = Record<string, unknown> & {
  title?: string
  slug?: string
  productCategory?: string
  provider?: { providerName?: string }
  metaTitle?: string
  metaDescription?: string
}

const beforeValidateOP: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data
  const d = data as OPData

  if (!d.slug && typeof d.title === 'string') {
    d.slug = slugify(d.title)
  }

  const catLabel = humanizeProductCategory(d.productCategory)
  const providerName = d.provider?.providerName

  if (!d.metaTitle && d.title) {
    const full = catLabel
      ? `${d.title} – ${catLabel} | Satyakii Finadvisors`
      : `${d.title} | Satyakii Finadvisors`
    d.metaTitle = full.length <= 60 ? full : truncateAtWord(`${d.title}`, 60)
  }

  if (!d.metaDescription && d.title) {
    const providerPart = providerName ? `${d.title} from ${providerName}. ` : `${d.title}. `
    const catPart = catLabel ? `${catLabel} product. ` : ''
    const full = `${providerPart}${catPart}View key facts, eligibility, documents required, and FAQs.`
    if (full.length <= 160) {
      d.metaDescription = full
    } else {
      const trimmed = `${providerPart}${catPart}View key facts and FAQs.`
      d.metaDescription = trimmed.length <= 160 ? trimmed : truncateAtWord(trimmed, 160)
    }
  }

  return d
}

const logSaved: CollectionAfterChangeHook = ({ doc, operation }) => {
  const d = doc as {
    title?: string
    productCategory?: string
    id?: string | number
  }
  logger.info(
    {
      title: d.title,
      productCategory: d.productCategory,
      id: d.id,
      operation,
    },
    'Other product saved.',
  )
  return doc
}

const logDeleted: CollectionAfterDeleteHook = ({ doc }) => {
  const d = doc as { title?: string; id?: string | number }
  logger.info({ title: d.title, id: d.id }, 'Other product deleted.')
}

const basicsSection: Field[] = [
  {
    name: 'hero',
    type: 'group',
    fields: [
      { name: 'subtitle', type: 'text' },
      { name: 'heroImage', type: 'upload', relationTo: 'media' },
      { name: 'bannerImage', type: 'upload', relationTo: 'media' },
    ],
  },
  {
    name: 'provider',
    type: 'group',
    admin: {
      description:
        "The entity that actually provides this product. For FDs it's the bank/NBFC; for insurance it's the insurer; for loans it's the lender.",
    },
    fields: [
      { name: 'providerName', type: 'text', required: true },
      { name: 'providerLogo', type: 'upload', relationTo: 'media' },
      {
        name: 'providerType',
        type: 'text',
        admin: { description: "Free text e.g. 'Bank', 'NBFC', 'Life Insurer'" },
      },
      { name: 'providerWebsite', type: 'text' },
    ],
  },
]

const keyFactsSection: Field[] = [
  {
    name: 'keyFacts',
    type: 'array',
    maxRows: 15,
    labels: { singular: 'Key Fact', plural: 'Key Facts' },
    admin: {
      description:
        "These render as a labeled facts table on the product card and detail page. Order matters. Use 'indicative' on any rate/return values.",
    },
    fields: [
      {
        name: 'label',
        type: 'text',
        required: true,
        admin: {
          description:
            "e.g. 'Interest Rate', 'Tenure', 'Min Investment', 'Sum Assured', 'Loan Amount'",
        },
      },
      {
        name: 'value',
        type: 'text',
        required: true,
        admin: {
          description:
            "Free text. Use 'indicative' for any rate/return/yield values. Example: 'Indicative 7.5% p.a.', 'Up to ₹50 Lakhs', '12-60 months'",
        },
      },
      { name: 'sortOrder', type: 'number', defaultValue: 100 },
    ],
  },
]

const contentSection: Field[] = [
  {
    name: 'shortPitch',
    type: 'text',
    validate: validateMaxLen(200),
    admin: { description: 'One-line tagline. Hard cap at 200 chars.' },
  },
  { name: 'description', type: 'richText' },
  {
    name: 'whyConsider',
    type: 'array',
    maxRows: 6,
    labels: { singular: 'Reason', plural: 'Why Consider' },
    fields: [
      { name: 'text', type: 'text', required: true },
      {
        name: 'icon',
        type: 'text',
        admin: { description: 'Lucide icon name' },
      },
    ],
  },
  {
    name: 'importantNotes',
    type: 'array',
    maxRows: 8,
    labels: { singular: 'Note', plural: 'Important Notes' },
    validate: validateImportantNotes,
    admin: {
      description:
        'Disclosures, eligibility, exclusions, fine print. Required for insurance and fixed-deposit categories. Insurance must list exclusions, loans must mention rates change, etc.',
    },
    fields: [
      { name: 'text', type: 'text', required: true },
      {
        name: 'severity',
        type: 'select',
        required: true,
        defaultValue: 'info',
        options: [
          { label: 'Info', value: 'info' },
          { label: 'Warning', value: 'warning' },
          { label: 'Critical', value: 'critical' },
        ],
      },
    ],
  },
  {
    name: 'eligibility',
    type: 'richText',
    admin: { description: 'Who can avail this product. Free text.' },
  },
  {
    name: 'documentsRequired',
    type: 'array',
    maxRows: 12,
    labels: { singular: 'Document', plural: 'Documents Required' },
    fields: [
      { name: 'documentName', type: 'text', required: true },
      { name: 'notes', type: 'text' },
    ],
  },
  {
    name: 'howItWorks',
    type: 'array',
    maxRows: 10,
    labels: { singular: 'Step', plural: 'How It Works' },
    fields: [
      { name: 'stepNumber', type: 'number', required: true },
      { name: 'title', type: 'text', required: true },
      { name: 'description', type: 'richText' },
    ],
  },
  {
    name: 'productFAQs',
    type: 'array',
    maxRows: 12,
    labels: { singular: 'FAQ', plural: 'Product FAQs' },
    fields: [
      { name: 'question', type: 'text', required: true },
      { name: 'answer', type: 'richText', required: true },
    ],
  },
  {
    name: 'attachments',
    type: 'array',
    maxRows: 10,
    labels: { singular: 'Attachment', plural: 'Attachments' },
    fields: [
      { name: 'file', type: 'upload', relationTo: 'media', required: true },
      { name: 'label', type: 'text', required: true },
      { name: 'sortOrder', type: 'number', defaultValue: 100 },
    ],
  },
]

const displaySeoSection: Field[] = [
  {
    name: 'tags',
    type: 'relationship',
    relationTo: 'tags',
    hasMany: true,
    filterOptions: { appliesTo: { in: ['other_products', 'all'] } },
  },
  {
    name: 'badges',
    type: 'relationship',
    relationTo: 'badges',
    hasMany: true,
    filterOptions: { appliesTo: { in: ['other_products', 'all'] } },
  },
  { name: 'featuredOnHomepage', type: 'checkbox', defaultValue: false },
  { name: 'cardImage', type: 'upload', relationTo: 'media' },
  { name: 'listingPriority', type: 'number', defaultValue: 100 },
  {
    name: 'ctaLabel',
    type: 'text',
    defaultValue: 'Enquire Now',
    validate: validateCtaLabel,
    admin: {
      description:
        "CTA button label. Hard rule: must remain 'Enquire Now' or similar non-transactional language. NEVER 'Buy Now'.",
    },
  },
  {
    name: 'ctaLink',
    type: 'text',
    defaultValue: '/enquire',
    admin: {
      description:
        'Defaults to the generic enquiry page. Override only if a specific landing page exists.',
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
  { name: 'ogImage', type: 'upload', relationTo: 'media' },
]

export const OtherProducts: CollectionConfig = {
  slug: 'other-products',
  labels: { singular: 'Other Product', plural: 'Other Products' },
  access: {
    read: readPublic,
    create: canEditProducts,
    update: canEditProducts,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessProducts,
    useAsTitle: 'title',
    defaultColumns: ['title', 'productCategory', 'status', 'featuredOnHomepage'],
    listSearchableFields: ['title', 'slug'],
    group: 'Catalog',
    description:
      'Flexible catalog for FDs, Pre-IPO, Insurance, Loans, Estate Planning. CTA copy is gated: only non-transactional language ("Enquire Now") is allowed.',
  },
  hooks: {
    beforeValidate: [beforeValidateOP],
    afterChange: [logSaved, audit.afterChange],
    afterDelete: [logDeleted, audit.afterDelete],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeChange: [slugifyFromTitle] },
      admin: { description: 'Auto-generated from title on save.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Coming Soon', value: 'coming_soon' },
        { label: 'Discontinued', value: 'discontinued' },
      ],
    },
    {
      name: 'productCategory',
      type: 'select',
      required: true,
      options: [
        { label: 'Fixed Deposit', value: 'fixed_deposit' },
        { label: 'Pre-IPO Equity', value: 'pre_ipo_equity' },
        { label: 'Life Insurance', value: 'life_insurance' },
        { label: 'General Insurance', value: 'general_insurance' },
        { label: 'Health Insurance', value: 'health_insurance' },
        { label: 'Personal Loan', value: 'loan_personal' },
        { label: 'Home Loan', value: 'loan_home' },
        { label: 'Mortgage Loan', value: 'loan_mortgage' },
        { label: 'Business Loan', value: 'loan_business' },
        { label: 'Estate Planning', value: 'estate_planning' },
        { label: 'PMS', value: 'pms' },
        { label: 'AIF', value: 'aif' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        { label: 'Basics', fields: basicsSection },
        { label: 'Key Facts', fields: keyFactsSection },
        { label: 'Content', fields: contentSection },
        { label: 'Display & SEO', fields: displaySeoSection },
      ],
    },
  ],
}

export default OtherProducts
