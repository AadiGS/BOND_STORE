import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

const today = new Date()
const offsetDays = (n: number) => {
  const d = new Date(today)
  d.setDate(d.getDate() + n)
  return d.toISOString()
}

async function seedBanners() {
  if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
    logger.error('DATABASE_URL / PAYLOAD_SECRET not set. Aborting seed.')
    process.exit(1)
  }

  const payload = await getPayload({ config })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const create = payload.create as (args: any) => Promise<{ id: string | number }>

  const mediaList = await payload.find({ collection: 'media', limit: 1 })
  if (mediaList.totalDocs === 0) {
    logger.warn(
      'No media uploaded yet — banner seed requires image uploads. Skipping. Upload one image via /admin/collections/media and re-run.',
    )
    process.exit(0)
  }
  const sampleMediaId = mediaList.docs[0]!.id

  const slug = 'sample-banner'
  const existing = await payload.find({
    collection: 'banners',
    where: { slug: { equals: slug } },
    limit: 1,
  })
  if (existing.totalDocs > 0) {
    logger.info({ slug }, 'Banner already exists, skipping.')
    process.exit(0)
  }

  const created = await create({
    collection: 'banners',
    data: {
      name: 'Sample Banner',
      slug,
      imageDesktop: sampleMediaId,
      imageMobile: sampleMediaId,
      headline: 'Explore listed bonds with indicative YTM up to 11%',
      subheadline: 'Curated by Satyakii Finadvisors. Information only — please consult before investing.',
      ctaLabel: 'Enquire Now',
      ctaLink: '/enquire',
      targetPages: ['homepage'],
      startDate: offsetDays(-1),
      endDate: offsetDays(30),
      sortOrder: 100,
    },
  })

  logger.info({ slug, id: created.id }, 'Banner seeded.')
  process.exit(0)
}

seedBanners().catch((err) => {
  logger.error({ err }, 'Banner seed failed.')
  process.exit(1)
})
