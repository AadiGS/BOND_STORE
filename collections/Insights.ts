import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
  FieldHook,
} from 'payload'

import {
  canEditContent,
  hiddenUnlessContent,
  readPublishedOrAuth,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks(
  'insights',
  (doc) => (doc?.title as string) || (doc?.slug as string),
  {
    afterChange: (doc) => ({
      paths: [
        doc?.slug ? `/insights/${doc.slug}` : null,
        '/insights',
        '/',
      ].filter((p): p is string => Boolean(p)),
    }),
    afterDelete: () => ({ paths: ['/insights', '/'] }),
  },
)
import { allBlocks } from '../blocks'
import { validateMaxLen } from '../globals/_validators'
import { logger } from '../lib/logger'
import { slugify } from '../lib/slugify'
import { countWords, extractPlainText, truncateAtWord } from '../lib/text-utils'

const slugifyFromTitle: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const title = (siblingData as { title?: string } | undefined)?.title
  if (typeof title === 'string' && title.length > 0) return slugify(title)
  return value
}

type InsightLayoutEntry = { blockType?: string; content?: unknown }

type InsightData = Record<string, unknown> & {
  title?: string
  status?: string
  publishedAt?: string | Date | null
  excerpt?: string
  content?: unknown
  contentBlocks?: InsightLayoutEntry[]
  readingTimeMinutes?: number
  metaTitle?: string
  metaDescription?: string
}

const beforeChangeInsight: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
}) => {
  if (!data) return data
  const d = data as InsightData

  const previousStatus = (originalDoc as { status?: string } | undefined)
    ?.status
  if (
    d.status === 'published' &&
    previousStatus !== 'published' &&
    !d.publishedAt
  ) {
    d.publishedAt = new Date().toISOString()
  }

  // Compute reading time from content + any text-block contentBlocks.
  let words = countWords(extractPlainText(d.content))
  if (Array.isArray(d.contentBlocks)) {
    for (const b of d.contentBlocks) {
      if (b?.blockType === 'text-block') {
        words += countWords(extractPlainText(b.content))
      }
    }
  }
  d.readingTimeMinutes = Math.max(1, Math.ceil(words / 200))

  if (!d.metaTitle && d.title) {
    d.metaTitle = truncateAtWord(
      `${d.title} | Insights | Satyakii Finadvisors`,
      60,
    )
  }

  if (!d.metaDescription && d.excerpt) {
    d.metaDescription = truncateAtWord(d.excerpt, 160)
  }

  return d
}

const logSaved: CollectionAfterChangeHook = ({ doc, operation }) => {
  const d = doc as { title?: string; slug?: string; id?: string | number }
  logger.info(
    { title: d.title, slug: d.slug, id: d.id, operation },
    'Insight saved.',
  )
  return doc
}

const logDeleted: CollectionAfterDeleteHook = ({ doc }) => {
  const d = doc as { title?: string; id?: string | number }
  logger.info({ title: d.title, id: d.id }, 'Insight deleted.')
}

export const Insights: CollectionConfig = {
  slug: 'insights',
  labels: { singular: 'Insight', plural: 'Insights' },
  access: {
    read: readPublishedOrAuth,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'author', 'status', 'publishedAt'],
    listSearchableFields: ['title', 'slug'],
    group: 'Content',
    description: 'Blog / insights articles for SEO and investor education.',
  },
  hooks: {
    beforeChange: [beforeChangeInsight],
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
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
        { label: 'Archived', value: 'archived' },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        readOnly: true,
        description:
          'Auto-populated the first time the insight transitions to published.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            {
              name: 'excerpt',
              type: 'textarea',
              required: true,
              validate: validateMaxLen(300),
              admin: {
                description:
                  'Short summary shown on listing pages and used as meta description fallback. Hard cap 300 chars.',
              },
            },
            {
              name: 'coverImage',
              type: 'upload',
              relationTo: 'media',
              required: true,
            },
            { name: 'coverImageCaption', type: 'text' },
            { name: 'content', type: 'richText', required: true },
            {
              name: 'contentBlocks',
              type: 'blocks',
              blocks: allBlocks,
              admin: {
                description:
                  'Additional structured content blocks below the main article. Optional.',
              },
            },
          ],
        },
        {
          label: 'Meta',
          fields: [
            {
              name: 'author',
              type: 'relationship',
              relationTo: 'team',
              required: true,
            },
            {
              name: 'category',
              type: 'select',
              required: true,
              options: [
                { label: 'Bond Basics', value: 'bond_basics' },
                { label: 'Mutual Funds', value: 'mutual_funds' },
                { label: 'Tax', value: 'tax' },
                { label: 'Market News', value: 'market_news' },
                { label: 'Regulatory Updates', value: 'regulatory_updates' },
                { label: 'Investor Education', value: 'investor_education' },
                { label: 'Case Studies', value: 'case_studies' },
                { label: 'Other', value: 'other' },
              ],
            },
            {
              name: 'tags',
              type: 'relationship',
              relationTo: 'tags',
              hasMany: true,
              filterOptions: {
                appliesTo: {
                  in: ['all', 'bonds', 'mutual_funds', 'other_products'],
                },
              },
            },
            {
              name: 'readingTimeMinutes',
              type: 'number',
              admin: {
                readOnly: true,
                description: 'Auto-calculated from content word count.',
              },
            },
            {
              name: 'relatedInsights',
              type: 'relationship',
              relationTo: 'insights',
              hasMany: true,
              admin: {
                description:
                  'Manually picked related articles (up to ~4). If left empty, frontend can auto-suggest by category/tag.',
              },
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            {
              name: 'metaTitle',
              type: 'text',
              validate: validateMaxLen(60),
              admin: { description: 'Auto-generated. Override if needed.' },
            },
            {
              name: 'metaDescription',
              type: 'textarea',
              validate: validateMaxLen(160),
              admin: {
                description: 'Auto-generated from excerpt. Override if needed.',
              },
            },
            { name: 'ogImage', type: 'upload', relationTo: 'media' },
            { name: 'noIndex', type: 'checkbox', defaultValue: false },
          ],
        },
      ],
    },
  ],
}

export default Insights
