import path from 'path'
import { fileURLToPath } from 'url'

import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import {
  AMCs,
  Badges,
  Banners,
  Bonds,
  FAQs,
  Insights,
  Issuers,
  Leads,
  Media,
  Menus,
  MutualFunds,
  OtherProducts,
  Pages,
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
  LegalBlocks,
  SEODefaults,
  SiteSettings,
  Theme,
} from './globals'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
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
    FAQs,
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
})
