import path from 'path'
import { fileURLToPath } from 'url'

import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import {
  AMCs,
  AuditLogs,
  Badges,
  Banners,
  Bonds,
  Customers,
  FAQs,
  Insights,
  Invoices,
  Issuers,
  Leads,
  Media,
  Menus,
  MutualFunds,
  OtherProducts,
  Pages,
  SecureMedia,
  Tags,
  Team,
  Users,
} from './collections'
import {
  Brand,
  Compliance,
  EmailSettings,
  Footer,
  Header,
  InvoiceSettings,
  LegalBlocks,
  PriceRefreshSettings,
  SEODefaults,
  SiteSettings,
  Theme,
} from './globals'
import { startPriceRefreshScheduler } from './lib/price-refresh-scheduler'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

type DocLike = Record<string, unknown> & { slug?: string }

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    // Admin favicon resolves to the current Brand.favicon (or Brand.logoLight)
    // via the /api/favicon route, so it stays in sync whenever the editor
    // uploads a new logo.
    meta: {
      titleSuffix: ' — Satyakii Finadvisors',
      icons: [
        { rel: 'icon', type: 'image/png', url: '/api/favicon' },
        { rel: 'shortcut icon', type: 'image/png', url: '/api/favicon' },
        { rel: 'apple-touch-icon', type: 'image/png', url: '/api/favicon' },
      ],
    },
    components: {
      graphics: {
        Logo: '@/components/admin/BrandLogo#default',
        Icon: '@/components/admin/BrandIcon#default',
      },
      beforeNavLinks: [
        '@/components/admin/MaturityTrackerNavLink#default',
      ],
      views: {
        maturityTracker: {
          Component: '@/components/admin/MaturityTracker#default',
          path: '/maturity-tracker',
          meta: { title: 'Bond Maturity Tracker' },
        },
      },
    },
    livePreview: {
      url: ({
        collectionConfig,
        data,
      }: {
        collectionConfig?: { slug?: string }
        data: DocLike
      }) => {
        const slug = (data?.slug as string | undefined) ?? ''
        switch (collectionConfig?.slug) {
          case 'pages':
            return slug === 'home'
              ? `${siteUrl()}/?live-preview=true`
              : `${siteUrl()}/${slug}?live-preview=true`
          case 'insights':
            return `${siteUrl()}/insights/${slug}?live-preview=true`
          case 'bonds':
            return `${siteUrl()}/bonds/${slug}?live-preview=true`
          case 'mutual-funds':
            return `${siteUrl()}/mutual-funds/${slug}?live-preview=true`
          case 'other-products':
            return `${siteUrl()}/products/${slug}?live-preview=true`
          default:
            return siteUrl()
        }
      },
      collections: [
        'pages',
        'insights',
        'bonds',
        'mutual-funds',
        'other-products',
      ],
      breakpoints: [
        { name: 'mobile', label: 'Mobile', width: 375, height: 667 },
        { name: 'tablet', label: 'Tablet', width: 768, height: 1024 },
        { name: 'desktop', label: 'Desktop', width: 1440, height: 900 },
      ],
    },
  },
  collections: [
    Users,
    Media,
    Tags,
    Badges,
    Team,
    Menus,
    Issuers,
    Bonds,
    AMCs,
    MutualFunds,
    OtherProducts,
    Banners,
    Pages,
    Insights,
    Leads,
    Customers,
    Invoices,
    SecureMedia,
    FAQs,
    AuditLogs,
  ],
  globals: [
    Brand,
    Theme,
    Header,
    Footer,
    SEODefaults,
    Compliance,
    LegalBlocks,
    EmailSettings,
    SiteSettings,
    InvoiceSettings,
    PriceRefreshSettings,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  onInit: async (payload) => {
    // Start the in-app daily price-refresh scheduler (reads the Price Refresh
    // global). Skip during `next build` — onInit also runs there for SSG, but
    // arming a timer / querying the schedule then is pointless. It runs for real
    // on server start. Safe to call repeatedly — it stops any prior task first.
    if (process.env.NEXT_PHASE === 'phase-production-build') return
    void startPriceRefreshScheduler(payload).catch((err) => {
      payload.logger.error(
        { err },
        'Failed to start price-refresh scheduler.',
      )
    })
  },
})
