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
  'pages',
  (doc) => (doc?.title as string) || (doc?.slug as string),
  {
    // `home` slug maps to '/' route; everything else maps to '/<slug>'.
    // Always revalidate '/' too so the header / footer / homepage hero
    // pick up changes to any Page when those reference its content.
    afterChange: (doc) => {
      const slug = doc?.slug as string | undefined
      if (!slug) return { paths: ['/'] }
      if (slug === 'home') return { paths: ['/'] }
      return { paths: [`/${slug}`, '/'] }
    },
    afterDelete: (doc) => {
      const slug = doc?.slug as string | undefined
      if (!slug) return { paths: ['/'] }
      if (slug === 'home') return { paths: ['/'] }
      return { paths: [`/${slug}`, '/'] }
    },
  },
)
import { allBlocks } from '../blocks'
import { validateMaxLen } from '../globals/_validators'
import { logger } from '../lib/logger'
import { slugify } from '../lib/slugify'
import { extractPlainText, truncateAtWord } from '../lib/text-utils'

const slugifyFromTitle: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const title = (siblingData as { title?: string } | undefined)?.title
  if (typeof title === 'string' && title.length > 0) return slugify(title)
  return value
}

const SITE_DEFAULT_DESCRIPTION =
  'Satyakii Finadvisors LLP — listed bonds, mutual funds, and fixed-income solutions. Information and enquiry site.'

type PageLayoutEntry = { blockType?: string; content?: unknown }

type PageData = Record<string, unknown> & {
  title?: string
  slug?: string
  status?: string
  publishedAt?: string | Date | null
  layout?: PageLayoutEntry[]
  metaTitle?: string
  metaDescription?: string
}

const beforeChangePage: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
}) => {
  const d = data as PageData
  if (!d) return d

  if (!d.slug && typeof d.title === 'string') {
    d.slug = slugify(d.title)
  }

  // Stamp publishedAt the first time the page transitions to published.
  const previousStatus = (originalDoc as { status?: string } | undefined)
    ?.status
  if (
    d.status === 'published' &&
    previousStatus !== 'published' &&
    !d.publishedAt
  ) {
    d.publishedAt = new Date().toISOString()
  }

  if (!d.metaTitle && d.title) {
    d.metaTitle = truncateAtWord(`${d.title} | Satyakii Finadvisors`, 60)
  }

  if (!d.metaDescription) {
    const firstTextBlock = Array.isArray(d.layout)
      ? d.layout.find((b) => b?.blockType === 'text-block')
      : undefined
    const firstText = firstTextBlock
      ? extractPlainText(firstTextBlock.content)
      : ''
    const seed = firstText || SITE_DEFAULT_DESCRIPTION
    d.metaDescription = truncateAtWord(seed, 160)
  }

  return d
}

const logSaved: CollectionAfterChangeHook = ({ doc, operation }) => {
  const d = doc as { title?: string; slug?: string; id?: string | number }
  logger.info(
    { title: d.title, slug: d.slug, id: d.id, operation },
    'Page saved.',
  )
  return doc
}

const logDeleted: CollectionAfterDeleteHook = ({ doc }) => {
  const d = doc as { title?: string; id?: string | number }
  logger.info({ title: d.title, id: d.id }, 'Page deleted.')
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  access: {
    read: readPublishedOrAuth,
    create: canEditContent,
    update: canEditContent,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessContent,
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'status', 'publishedAt'],
    listSearchableFields: ['title', 'slug'],
    group: 'Content',
    description:
      'Page builder. Add and reorder blocks under the Layout tab; the frontend renders them top-to-bottom.',
  },
  hooks: {
    beforeChange: [beforeChangePage],
    afterChange: [logSaved, audit.afterChange],
    afterDelete: [logDeleted, audit.afterDelete],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: { description: 'Page title for the admin and browser tab.' },
    },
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
          'Auto-populated the first time the page transitions to published.',
      },
    },
    {
      name: 'pageOutline',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: '/components/admin/PageOutline#PageOutline',
        },
      },
    },
    {
      name: 'adminNote',
      type: 'textarea',
      admin: {
        description:
          'Admin-only internal note. NOT rendered on the public site. Use for legal-review reminders, content provenance, or editor handoff context.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Layout',
          fields: [
            {
              name: 'blockInserter',
              type: 'ui',
              admin: {
                components: {
                  Field: '/components/admin/BlockInserter#BlockInserter',
                },
              },
            },
            {
              name: 'layout',
              type: 'blocks',
              blocks: allBlocks,
              admin: {
                description:
                  'Use the Insert block panel above to add a new block at any position (top, after block N, or bottom). Drag rows here to reorder; each row\'s ⋯ menu has Duplicate / Remove / Add row above / Add row below.',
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
              admin: {
                description:
                  'Auto-generated. Override if needed. Hard cap 60 chars.',
              },
            },
            {
              name: 'metaDescription',
              type: 'textarea',
              validate: validateMaxLen(160),
              admin: {
                description:
                  'Auto-generated from the first Text Block. Override if needed. Hard cap 160 chars.',
              },
            },
            { name: 'ogImage', type: 'upload', relationTo: 'media' },
            { name: 'noIndex', type: 'checkbox', defaultValue: false },
            { name: 'canonicalUrl', type: 'text' },
          ],
        },
        {
          label: 'Settings',
          fields: [
            {
              name: 'showInNavigation',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  "If true, this page can be referenced in the Header global's nav items by slug.",
              },
            },
            {
              name: 'requiresAuthentication',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Not used in v1 since site has no user login. Reserved for future.',
              },
            },
            {
              name: 'redirectFromSlugs',
              type: 'array',
              labels: { singular: 'Old slug', plural: 'Old slugs' },
              admin: {
                description:
                  'Slugs that should 301-redirect to this page. Useful when renaming pages.',
              },
              fields: [{ name: 'oldSlug', type: 'text', required: true }],
            },
          ],
        },
      ],
    },
  ],
}

export default Pages
