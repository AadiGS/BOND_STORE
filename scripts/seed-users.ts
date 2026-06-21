/**
 * Seed test users for each non-super-admin role.
 *
 * Dev-only: predictable credentials so phase QA can rapidly switch roles.
 * Skips creation if a user with the email already exists (idempotent).
 *
 * Passwords come from env vars when present, else fall back to a known
 * dev default. PRODUCTION MUST NOT RUN THIS SEED unprotected — see
 * docs/production-seed.md.
 */

import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

type SeedUser = {
  email: string
  password: string
  name: string
  role: 'content_editor' | 'product_manager' | 'sales'
}

const TEST_USERS: SeedUser[] = [
  {
    email: process.env.SEED_CONTENT_EDITOR_EMAIL ?? 'editor@satyakii.local',
    password: process.env.SEED_CONTENT_EDITOR_PASSWORD ?? 'ContentEd123!',
    name: 'Test Content Editor',
    role: 'content_editor',
  },
  {
    email: process.env.SEED_PRODUCT_MANAGER_EMAIL ?? 'pm@satyakii.local',
    password: process.env.SEED_PRODUCT_MANAGER_PASSWORD ?? 'ProductMgr123!',
    name: 'Test Product Manager',
    role: 'product_manager',
  },
  {
    email: process.env.SEED_SALES_EMAIL ?? 'sales@satyakii.local',
    password: process.env.SEED_SALES_PASSWORD ?? 'SalesUser123!',
    name: 'Test Sales User',
    role: 'sales',
  },
]

async function seedUsers() {
  if (!process.env.DATABASE_URL) {
    logger.error('DATABASE_URL is not set. Aborting seed-users.')
    process.exit(1)
  }
  if (!process.env.PAYLOAD_SECRET) {
    logger.error('PAYLOAD_SECRET is not set. Aborting seed-users.')
    process.exit(1)
  }

  const payload = await getPayload({ config })

  for (const u of TEST_USERS) {
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: u.email } },
      limit: 1,
      depth: 0,
    })

    if (existing.totalDocs > 0) {
      logger.info(
        { email: u.email, role: u.role },
        'Test user already exists; skipping.',
      )
      continue
    }

    await payload.create({
      collection: 'users',
      data: {
        email: u.email,
        password: u.password,
        name: u.name,
        role: u.role,
      },
    })
    logger.info(
      { email: u.email, role: u.role },
      'Test user created.',
    )
  }

  process.exit(0)
}

seedUsers().catch((err) => {
  logger.error({ err }, 'seed-users failed.')
  process.exit(1)
})
