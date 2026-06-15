import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

const SEED_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@satyakii.local'
const SEED_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!'

async function seed() {
  if (!process.env.DATABASE_URL) {
    logger.error('DATABASE_URL is not set. Aborting seed.')
    process.exit(1)
  }
  if (!process.env.PAYLOAD_SECRET) {
    logger.error('PAYLOAD_SECRET is not set. Aborting seed.')
    process.exit(1)
  }

  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: SEED_EMAIL } },
    limit: 1,
  })

  if (existing.totalDocs > 0) {
    logger.info({ email: SEED_EMAIL }, 'Super admin already exists. Skipping.')
    process.exit(0)
  }

  await payload.create({
    collection: 'users',
    data: {
      email: SEED_EMAIL,
      password: SEED_PASSWORD,
      name: 'Super Admin',
      role: 'super_admin',
    },
  })

  logger.info({ email: SEED_EMAIL }, 'Super admin created successfully.')
  process.exit(0)
}

seed().catch((err) => {
  logger.error({ err }, 'Seed failed.')
  process.exit(1)
})
