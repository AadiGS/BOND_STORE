import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'
import { CONSENT_VERSION } from '../lib/consent-version'

type LeadSeed = Record<string, unknown> & {
  email: string
  name: string
}

const daysAgo = (n: number): string => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString()
}

const leads: LeadSeed[] = [
  {
    name: 'Aarav Mehta',
    email: 'aarav.mehta@example.com',
    phone: '+919820111111',
    city: 'Mumbai',
    pinCode: '400001',
    investmentAmountRange: '5l_10l',
    investmentHorizon: '3_5y',
    message: 'Looking at the Muthoot NCD. Would like more detail on credit risk.',
    sourceProductType: 'bond',
    sourceProductSlug: 'muthoot-finance-ncd-series-viii',
    sourceProductSnapshot: {
      displayName: 'Muthoot Finance Ltd NCD Series VIII',
      isin: 'INE414G07AZ3',
      pricePerBond: 1021,
      ytmComputed: 8.87,
      couponRate: 9.25,
    },
    sourcePageUrl:
      'http://localhost:3000/bonds/muthoot-finance-ncd-series-viii',
    consentContactGiven: true,
    consentContactAt: daysAgo(7),
    consentMarketingGiven: true,
    consentMarketingAt: daysAgo(7),
    consentWhatsappGiven: false,
    ageConfirmed: true,
    consentVersion: CONSENT_VERSION,
    submittedAt: daysAgo(7),
    status: 'qualified',
    userIp: '203.0.113.10',
    userAgent: 'Mozilla/5.0',
  },
  {
    name: 'Priya Rao',
    email: 'priya.rao@example.com',
    phone: '+919820222222',
    city: 'Bengaluru',
    pinCode: '560001',
    investmentAmountRange: '10l_25l',
    investmentHorizon: '5_10y',
    message: 'Interested in REC Limited NCD. How is settlement handled?',
    sourceProductType: 'bond',
    sourceProductSlug: 'rec-limited-ncd',
    sourceProductSnapshot: {
      displayName: 'REC Limited NCD',
      isin: 'INE020B07JE5',
      pricePerBond: 1050,
      ytmComputed: 7.95,
      couponRate: 8.5,
    },
    sourcePageUrl: 'http://localhost:3000/bonds/rec-limited-ncd',
    consentContactGiven: true,
    consentContactAt: daysAgo(3),
    consentMarketingGiven: false,
    consentWhatsappGiven: true,
    consentWhatsappAt: daysAgo(3),
    ageConfirmed: true,
    consentVersion: CONSENT_VERSION,
    submittedAt: daysAgo(3),
    status: 'contacted',
    userIp: '203.0.113.11',
    userAgent: 'Mozilla/5.0',
  },
  {
    name: 'Vikram Singh',
    email: 'vikram.singh@example.com',
    phone: '+919820333333',
    city: 'Delhi',
    pinCode: '110001',
    investmentAmountRange: '1l_5l',
    investmentHorizon: 'under_1y',
    message: 'Need short-tenure NCD for parking surplus.',
    sourceProductType: 'bond',
    sourceProductSlug: 'indiabulls-housing-finance-ncd',
    sourceProductSnapshot: {
      displayName: 'Indiabulls Housing Finance NCD',
      isin: 'INE148I07HK7',
      pricePerBond: 1000,
      ytmComputed: 11.06,
      couponRate: 11.06,
    },
    sourcePageUrl:
      'http://localhost:3000/bonds/indiabulls-housing-finance-ncd',
    consentContactGiven: true,
    consentContactAt: daysAgo(1),
    consentMarketingGiven: false,
    consentWhatsappGiven: false,
    ageConfirmed: true,
    consentVersion: CONSENT_VERSION,
    submittedAt: daysAgo(1),
    status: 'new',
    userIp: '203.0.113.12',
    userAgent: 'Mozilla/5.0',
  },
  {
    name: 'Neha Kapoor',
    email: 'neha.kapoor@example.com',
    phone: '+919820444444',
    city: 'Hyderabad',
    investmentAmountRange: '25l_1cr',
    investmentHorizon: 'above_10y',
    message:
      'Considering long-term equity exposure via HDFC Mid-Cap. Any direct-plan SIP options?',
    sourceProductType: 'mutual_fund',
    sourceProductSlug: 'hdfc-mid-cap-opportunities-fund-direct-growth',
    sourceProductSnapshot: {
      displayName:
        'HDFC Mid-Cap Opportunities Fund – Direct Plan – Growth',
      nav: 150.45,
      returns1Y: 18,
      returns3Y: 22,
      category: 'equity_mid_cap',
    },
    sourcePageUrl:
      'http://localhost:3000/mutual-funds/hdfc-mid-cap-opportunities-fund-direct-growth',
    consentContactGiven: true,
    consentContactAt: daysAgo(14),
    consentMarketingGiven: true,
    consentMarketingAt: daysAgo(14),
    consentWhatsappGiven: true,
    consentWhatsappAt: daysAgo(14),
    ageConfirmed: true,
    consentVersion: CONSENT_VERSION,
    submittedAt: daysAgo(14),
    status: 'won',
    userIp: '203.0.113.13',
    userAgent: 'Mozilla/5.0',
  },
  {
    name: 'Rohan Iyer',
    email: 'rohan.iyer@example.com',
    phone: '+919820555555',
    city: 'Pune',
    investmentAmountRange: 'under_1l',
    investmentHorizon: 'not_sure',
    message: 'Just want to understand what bonds are. New to fixed income.',
    sourceProductType: 'general',
    sourcePageUrl: 'http://localhost:3000/why-bonds',
    sourceProductSnapshot: {},
    consentContactGiven: true,
    consentContactAt: daysAgo(30),
    consentMarketingGiven: false,
    consentWhatsappGiven: false,
    ageConfirmed: true,
    consentVersion: CONSENT_VERSION,
    submittedAt: daysAgo(30),
    status: 'lost',
    userIp: '203.0.113.14',
    userAgent: 'Mozilla/5.0',
  },
]

async function seedLeads() {
  if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
    logger.error('DATABASE_URL / PAYLOAD_SECRET not set. Aborting seed.')
    process.exit(1)
  }

  const payload = await getPayload({ config })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const create = payload.create as (a: any) => Promise<{ id: string | number }>

  for (const lead of leads) {
    const existing = await payload.find({
      collection: 'leads',
      where: { email: { equals: lead.email } },
      limit: 1,
    })
    if (existing.totalDocs > 0) {
      logger.info({ email: lead.email }, 'Lead already exists, skipping.')
      continue
    }
    // Suppress lead-created emails on seed runs.
    const created = await create({
      collection: 'leads',
      data: lead,
      context: { skipLeadNotifications: true },
    })
    logger.info(
      { email: lead.email, name: lead.name, id: created.id },
      'Lead seeded.',
    )
  }

  logger.info({ count: leads.length }, 'Lead seed complete.')
  process.exit(0)
}

seedLeads().catch((err) => {
  logger.error({ err }, 'Lead seed failed.')
  process.exit(1)
})
