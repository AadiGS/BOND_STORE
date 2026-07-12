/**
 * One-time migration: strip the redundant " | Satyakii Finadvisors" suffix
 * from Pages.metaTitle on records where it's already present.
 *
 * Why this exists
 * ----------------
 * The root layout applies seo-defaults.titleTemplate ("%s | Satyakii
 * Finadvisors") to every page's title. scripts/_legal-pages.ts and
 * scripts/_marketing-pages.ts used to hardcode that same suffix directly
 * into metaTitle, so live pages rendered doubled titles, e.g.
 * "Privacy Policy | Satyakii Finadvisors | Satyakii Finadvisors". The seed
 * source has been fixed, but seed-pages.ts intentionally skips published
 * pages with real content (won't touch already-live docs), so the six
 * already-seeded records below need a one-off, metaTitle-only fix.
 *
 * Scope: touches ONLY the metaTitle field on the listed slugs. Does not
 * touch layout, status, metaDescription, or anything else.
 *
 * Idempotency
 * -----------
 * Re-running is safe: only strips the suffix if it's still present, so a
 * doc that's already been fixed (or never had the suffix) is left alone.
 *
 * Usage
 * -----
 *   pnpm migrate:meta-titles
 */
import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

const SUFFIX = ' | Satyakii Finadvisors'
const SLUGS = [
  'privacy-policy',
  'terms',
  'disclaimers',
  'cookie-policy',
  'grievance-redressal',
  'more-products',
]

async function run() {
  if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
    logger.error('DATABASE_URL / PAYLOAD_SECRET not set. Aborting.')
    process.exit(1)
  }

  const payload = await getPayload({ config })
  let fixed = 0
  let skipped = 0

  for (const slug of SLUGS) {
    const found = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    })
    if (found.totalDocs === 0) {
      logger.warn({ slug }, 'No page found for slug; skipping.')
      continue
    }
    const doc = found.docs[0] as unknown as {
      id: string | number
      metaTitle?: string
    }
    if (!doc.metaTitle?.endsWith(SUFFIX)) {
      logger.info(
        { slug, metaTitle: doc.metaTitle },
        'metaTitle already clean; skipping.',
      )
      skipped++
      continue
    }
    const next = doc.metaTitle.slice(0, -SUFFIX.length)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (payload as any).update({
      collection: 'pages',
      id: doc.id,
      data: { metaTitle: next },
    })
    logger.info(
      { slug, id: doc.id, before: doc.metaTitle, after: next },
      'metaTitle fixed.',
    )
    fixed++
  }

  logger.info({ fixed, skipped, total: SLUGS.length }, 'Migration complete.')
  process.exit(0)
}

run().catch((err) => {
  logger.error({ err }, 'Migration failed.')
  process.exit(1)
})
