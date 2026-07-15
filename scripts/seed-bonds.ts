import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

type IssuerSeed = Record<string, unknown> & {
  slug: string
  name: string
}

type BondSeed = Record<string, unknown> & {
  isin: string
  displayName: string
  /** key into the issuers map, resolved to an issuer id at seed time */
  issuerSlug: string
}

const today = new Date()
const offsetDays = (n: number) => {
  const d = new Date(today)
  d.setDate(d.getDate() + n)
  return d.toISOString()
}
const settlementT2 = offsetDays(2)

const issuers: IssuerSeed[] = [
  {
    slug: 'muthoot-finance-ltd',
    name: 'Muthoot Finance Ltd',
    shortName: 'Muthoot',
    issuerType: 'nbfc',
    sector: 'Gold loans',
    website: 'https://www.muthootfinance.com',
    foundedYear: 1939,
    headquarters: 'Kochi, Kerala',
    creditRatingDefault: 'AA / Stable',
    isActive: true,
  },
  {
    slug: 'rec-limited',
    name: 'REC Limited',
    shortName: 'REC',
    issuerType: 'psu',
    sector: 'Power infrastructure financing',
    website: 'https://recindia.nic.in',
    foundedYear: 1969,
    headquarters: 'Gurugram, Haryana',
    creditRatingDefault: 'AAA / Stable',
    isActive: true,
  },
  {
    slug: 'indiabulls-housing-finance-ltd',
    name: 'Indiabulls Housing Finance Ltd',
    shortName: 'Indiabulls HFL',
    issuerType: 'housing_finance',
    sector: 'Housing finance',
    website: 'https://www.indiabullshomeloans.com',
    foundedYear: 2005,
    headquarters: 'Mumbai, Maharashtra',
    creditRatingDefault: 'AA',
    isActive: true,
  },
  {
    slug: 'power-finance-corporation',
    name: 'Power Finance Corporation Ltd',
    shortName: 'PFC',
    issuerType: 'psu',
    sector: 'Power infrastructure financing',
    website: 'https://www.pfcindia.com',
    foundedYear: 1986,
    headquarters: 'New Delhi',
    creditRatingDefault: 'AAA / Stable',
    isActive: true,
  },
  {
    slug: 'hdfc-bank-ltd',
    name: 'HDFC Bank Ltd',
    shortName: 'HDFC Bank',
    issuerType: 'bank',
    sector: 'Private sector banking',
    website: 'https://www.hdfcbank.com',
    foundedYear: 1994,
    headquarters: 'Mumbai, Maharashtra',
    creditRatingDefault: 'AAA / Stable',
    isActive: true,
  },
  {
    slug: 'state-bank-of-india',
    name: 'State Bank of India',
    shortName: 'SBI',
    issuerType: 'bank',
    sector: 'Public sector banking',
    website: 'https://www.sbi.co.in',
    foundedYear: 1955,
    headquarters: 'Mumbai, Maharashtra',
    creditRatingDefault: 'AAA / Stable',
    isActive: true,
  },
]

const bonds: BondSeed[] = [
  {
    isin: 'INE414G07AZ3',
    displayName: 'Muthoot Finance Ltd NCD Series VIII',
    slug: 'muthoot-finance-ncd-series-viii',
    status: 'active',
    issuerSlug: 'muthoot-finance-ltd',
    bondCategory: 'regular',
    listing: 'nse',
    securityType: 'secured',
    assetCoverRatio: 1.1,
    payoutStructure: 'fixed_periodic',
    payoutFrequency: 'annual',
    couponRate: 9.25,
    couponBasis: 'fixed',
    faceValue: 1000,
    // Target YTM is the source of truth; pricePerBond is derived on save.
    targetYtm: 8.9,
    recordDateOffsetDays: 15,
    minOrderQty: 1,
    settlementDate: settlementT2,
    issueDate: '2024-10-15',
    firstCouponDate: '2025-10-15',
    maturityDate: offsetDays(900),
    creditRating: 'AA / Stable',
    ratingAgency: 'crisil',
    ratingOutlook: 'stable',
    shortPitch:
      'AA-rated NBFC with a long track record in gold-loan financing.',
    whyInvest: [
      { text: 'Fixed annual coupon of 9.25%.' },
      { text: 'Listed on NSE; can be exited via secondary market.' },
      { text: 'Backed by gold-loan collateral pool.' },
    ],
    risks: [
      {
        text: 'Issuer-specific credit risk; gold price volatility can affect collateral coverage.',
        severity: 'medium',
      },
      {
        text: 'Interest rate movements can affect indicative secondary-market prices.',
        severity: 'medium',
      },
    ],
  },
  {
    isin: 'INE020B07JE5',
    displayName: 'REC Limited NCD',
    slug: 'rec-limited-ncd',
    status: 'active',
    issuerSlug: 'rec-limited',
    bondCategory: 'regular',
    listing: 'both',
    securityType: 'secured',
    assetCoverRatio: 1.0,
    payoutStructure: 'fixed_periodic',
    payoutFrequency: 'semi_annual',
    couponRate: 8.5,
    couponBasis: 'fixed',
    faceValue: 1000,
    targetYtm: 7.8,
    recordDateOffsetDays: 15,
    minOrderQty: 1,
    settlementDate: settlementT2,
    issueDate: '2023-01-15',
    firstCouponDate: '2023-07-15',
    maturityDate: offsetDays(1800),
    creditRating: 'AAA / Stable',
    ratingAgency: 'crisil',
    ratingOutlook: 'stable',
    shortPitch:
      'Government-owned power-sector financier with AAA rating.',
    whyInvest: [
      { text: 'AAA-rated PSU issuer.' },
      { text: 'Semi-annual coupon payouts.' },
      { text: 'Listed on both NSE and BSE.' },
    ],
    risks: [
      {
        text: 'Long tenure exposes investor to interest-rate and policy risk.',
        severity: 'medium',
      },
      {
        text: 'Concentration in the power sector.',
        severity: 'low',
      },
    ],
  },
  {
    isin: 'INE148I07HK7',
    displayName: 'Indiabulls Housing Finance NCD',
    slug: 'indiabulls-housing-finance-ncd',
    status: 'active',
    issuerSlug: 'indiabulls-housing-finance-ltd',
    bondCategory: 'regular',
    listing: 'nse',
    securityType: 'secured',
    assetCoverRatio: 1.25,
    payoutStructure: 'fixed_periodic',
    payoutFrequency: 'monthly',
    couponRate: 11.06,
    couponBasis: 'fixed',
    faceValue: 1000,
    targetYtm: 11.0,
    recordDateOffsetDays: 15,
    minOrderQty: 1,
    settlementDate: settlementT2,
    issueDate: offsetDays(-30),
    firstCouponDate: offsetDays(0),
    maturityDate: offsetDays(492),
    creditRating: 'AA',
    ratingAgency: 'icra',
    ratingOutlook: 'stable',
    shortPitch: 'Monthly-payout NCD from a listed housing-finance company.',
    whyInvest: [
      { text: 'Monthly coupon payouts at 11.06% p.a.' },
      { text: 'Short tenure of roughly 16 months.' },
      { text: 'Listed on NSE.' },
    ],
    risks: [
      {
        text: 'NBFC sector risk including liquidity and asset-quality cycles.',
        severity: 'high',
      },
      {
        text: 'Higher coupon reflects higher credit and concentration risk.',
        severity: 'high',
      },
    ],
  },
  {
    isin: 'INE134E08LF8',
    displayName: 'Power Finance Corporation NCD 2027',
    slug: 'pfc-ncd-2027',
    status: 'active',
    issuerSlug: 'power-finance-corporation',
    bondCategory: 'regular',
    listing: 'bse',
    securityType: 'secured',
    assetCoverRatio: 1.0,
    payoutStructure: 'fixed_periodic',
    payoutFrequency: 'annual',
    couponRate: 7.85,
    couponBasis: 'fixed',
    faceValue: 1000,
    targetYtm: 8.0,
    recordDateOffsetDays: 15,
    minOrderQty: 1,
    settlementDate: settlementT2,
    issueDate: '2022-03-15',
    firstCouponDate: '2023-03-15',
    maturityDate: offsetDays(540),
    creditRating: 'AAA / Stable',
    ratingAgency: 'crisil',
    ratingOutlook: 'stable',
    shortPitch:
      'AAA-rated PSU bond from India\'s largest power-sector NBFC.',
    whyInvest: [
      { text: 'AAA rating with sovereign-linked credit profile.' },
      { text: 'Trading near par; predictable annual income.' },
      { text: 'BSE listed; reasonable secondary-market depth.' },
    ],
    risks: [
      {
        text: 'Power-sector concentration; policy changes can affect long-term outlook.',
        severity: 'low',
      },
      {
        text: 'Price sensitivity to interest-rate moves before maturity.',
        severity: 'low',
      },
    ],
  },
  {
    isin: 'INE040A08641',
    displayName: 'HDFC Bank Tier-2 Bond Series I',
    slug: 'hdfc-bank-tier-2-series-i',
    status: 'active',
    issuerSlug: 'hdfc-bank-ltd',
    bondCategory: 'tier_2',
    listing: 'nse',
    securityType: 'unsecured',
    payoutStructure: 'fixed_periodic',
    payoutFrequency: 'annual',
    couponRate: 7.7,
    couponBasis: 'fixed',
    faceValue: 1000,
    targetYtm: 7.6,
    recordDateOffsetDays: 15,
    minOrderQty: 10,
    settlementDate: settlementT2,
    issueDate: '2023-06-10',
    firstCouponDate: '2024-06-10',
    maturityDate: offsetDays(3000),
    creditRating: 'AAA / Stable',
    ratingAgency: 'crisil',
    ratingOutlook: 'stable',
    shortPitch:
      'Tier-2 subordinated bond from India\'s largest private bank, AAA rated.',
    whyInvest: [
      { text: 'AAA-rated bank issuer; stable interest income.' },
      { text: 'Long tenure offers visibility on yield over 8+ years.' },
    ],
    risks: [
      {
        text: 'Subordinated debt — ranks below senior creditors on liquidation.',
        severity: 'medium',
      },
      {
        text: 'Long tenure exposes investor to interest-rate risk on indicative price.',
        severity: 'medium',
      },
      {
        text: 'Bank-specific regulatory action could affect distributions.',
        severity: 'low',
      },
    ],
  },
  {
    isin: 'INE062A08066',
    displayName: 'State Bank of India Perpetual AT1',
    slug: 'sbi-perpetual-at1',
    status: 'active',
    issuerSlug: 'state-bank-of-india',
    bondCategory: 'perpetual',
    listing: 'both',
    securityType: 'unsecured',
    payoutStructure: 'fixed_periodic',
    payoutFrequency: 'annual',
    couponRate: 8.5,
    couponBasis: 'fixed',
    faceValue: 100000,
    targetYtm: 7.9,
    recordDateOffsetDays: 15,
    minOrderQty: 1,
    settlementDate: settlementT2,
    issueDate: '2021-09-20',
    firstCouponDate: '2022-09-20',
    // Perpetual — modelled with a long-dated call cycle for cashflow math.
    maturityDate: offsetDays(1825),
    creditRating: 'AA+ / Stable',
    ratingAgency: 'crisil',
    ratingOutlook: 'stable',
    shortPitch:
      'Additional Tier 1 (AT1) perpetual bond from State Bank of India.',
    whyInvest: [
      { text: 'Backed by India\'s largest public sector bank.' },
      { text: 'Higher coupon than vanilla senior debt.' },
      { text: 'Listed on both NSE and BSE.' },
    ],
    risks: [
      {
        text: 'AT1 coupons can be skipped at the bank\'s discretion without default.',
        severity: 'high',
      },
      {
        text: 'Principal can be written down if bank\'s Tier 1 ratio breaches the trigger.',
        severity: 'high',
      },
      {
        text: 'Perpetual structure — no fixed maturity; relies on call dates.',
        severity: 'medium',
      },
      {
        text: 'High minimum order quantity limits exit flexibility.',
        severity: 'medium',
      },
    ],
  },
]

async function seedBonds() {
  if (!process.env.DATABASE_URL) {
    logger.error('DATABASE_URL is not set. Aborting seed.')
    process.exit(1)
  }
  if (!process.env.PAYLOAD_SECRET) {
    logger.error('PAYLOAD_SECRET is not set. Aborting seed.')
    process.exit(1)
  }

  const payload = await getPayload({ config })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const create = payload.create as (args: any) => Promise<{
    id: string | number
    ytmComputed?: number | null
    currentYieldComputed?: number | null
    accruedInterestComputed?: number | null
  }>

  // Ensure tags + badges exist for showcase.
  async function ensureTag(slug: string, name: string, appliesTo: string) {
    const found = await payload.find({
      collection: 'tags',
      where: { slug: { equals: slug } },
      limit: 1,
    })
    if (found.totalDocs > 0 && found.docs[0]) return found.docs[0].id
    const c = await create({
      collection: 'tags',
      data: { slug, name, appliesTo, sortOrder: 10 },
    })
    return c.id
  }
  async function ensureBadge(name: string, label: string, appliesTo: string) {
    const found = await payload.find({
      collection: 'badges',
      where: { name: { equals: name } },
      limit: 1,
    })
    if (found.totalDocs > 0 && found.docs[0]) return found.docs[0].id
    const c = await create({
      collection: 'badges',
      data: {
        name,
        label,
        appliesTo,
        sortOrder: 10,
        color: '#FFFFFF',
        bgColor: '#DC2626',
      },
    })
    return c.id
  }

  const featuredTagId = await ensureTag('featured', 'Featured', 'bonds')
  const closingSoonBadgeId = await ensureBadge(
    'closing-soon',
    'Closing Soon',
    'bonds',
  )

  const issuerIdBySlug = new Map<string, string | number>()

  for (const issuer of issuers) {
    const existing = await payload.find({
      collection: 'issuers',
      where: { slug: { equals: issuer.slug } },
      limit: 1,
    })

    if (existing.totalDocs > 0 && existing.docs[0]) {
      issuerIdBySlug.set(issuer.slug, existing.docs[0].id)
      logger.info({ slug: issuer.slug }, 'Issuer already exists, reusing.')
      continue
    }

    const created = await create({ collection: 'issuers', data: issuer })
    issuerIdBySlug.set(issuer.slug, created.id)
    logger.info({ slug: issuer.slug, id: created.id }, 'Issuer seeded.')
  }

  for (const bond of bonds) {
    const existing = await payload.find({
      collection: 'bonds',
      where: { isin: { equals: bond.isin } },
      limit: 1,
    })

    if (existing.totalDocs > 0) {
      logger.info({ isin: bond.isin }, 'Bond already exists, skipping.')
      continue
    }

    const issuerId = issuerIdBySlug.get(bond.issuerSlug)
    if (!issuerId) {
      logger.error(
        { isin: bond.isin, issuerSlug: bond.issuerSlug },
        'Issuer not found for bond; skipping.',
      )
      continue
    }

    const { issuerSlug: _drop, ...bondPayload } = bond
    void _drop

    // Apply showcase tags/badges per the spec's seed instructions.
    const extras: Record<string, unknown> = {}
    if (bond.isin === 'INE414G07AZ3') {
      extras.tags = [featuredTagId]
    }
    if (bond.isin === 'INE148I07HK7') {
      extras.badges = [closingSoonBadgeId]
    }

    const created = await create({
      collection: 'bonds',
      data: { ...bondPayload, ...extras, issuer: issuerId },
    })
    logger.info(
      {
        isin: bond.isin,
        displayName: bond.displayName,
        issuerId,
        ytmComputed: created.ytmComputed,
        currentYieldComputed: created.currentYieldComputed,
        accruedInterestComputed: created.accruedInterestComputed,
      },
      'Bond seeded with computed yields.',
    )
  }

  logger.info(
    { issuers: issuers.length, bonds: bonds.length },
    'Bond seed complete.',
  )
  process.exit(0)
}

seedBonds().catch((err) => {
  logger.error({ err }, 'Bond seed failed.')
  process.exit(1)
})
