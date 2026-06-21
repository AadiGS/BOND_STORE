import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

type AmcSeed = Record<string, unknown> & {
  slug: string
  name: string
}

type MfSeed = Record<string, unknown> & {
  slug: string
  schemeName: string
  amcSlug: string
}

const amcs: AmcSeed[] = [
  {
    slug: 'hdfc-asset-management-company-ltd',
    name: 'HDFC Asset Management Company Ltd',
    shortName: 'HDFC AMC',
    foundedYear: 1999,
    headquarters: 'Mumbai, Maharashtra',
    ceoName: 'Navneet Munot',
    totalAUM: 668000,
    numberOfSchemes: 90,
    website: 'https://www.hdfcfund.com',
    isActive: true,
  },
  {
    slug: 'icici-prudential-asset-management-company-ltd',
    name: 'ICICI Prudential Asset Management Company Ltd',
    shortName: 'ICICI Pru AMC',
    foundedYear: 1993,
    headquarters: 'Mumbai, Maharashtra',
    ceoName: 'Nimesh Shah',
    totalAUM: 760000,
    numberOfSchemes: 95,
    website: 'https://www.icicipruamc.com',
    isActive: true,
  },
  {
    slug: 'sbi-funds-management-ltd',
    name: 'SBI Funds Management Ltd',
    shortName: 'SBI MF',
    foundedYear: 1987,
    headquarters: 'Mumbai, Maharashtra',
    ceoName: 'Shamsher Singh',
    totalAUM: 1050000,
    numberOfSchemes: 110,
    website: 'https://www.sbimf.com',
    isActive: true,
  },
  {
    slug: 'uti-asset-management-company-ltd',
    name: 'UTI Asset Management Company Ltd',
    shortName: 'UTI AMC',
    foundedYear: 2003,
    headquarters: 'Mumbai, Maharashtra',
    ceoName: 'Imtaiyazur Rahman',
    totalAUM: 320000,
    numberOfSchemes: 75,
    website: 'https://www.utimf.com',
    isActive: true,
  },
  {
    slug: 'axis-asset-management-company-ltd',
    name: 'Axis Asset Management Company Ltd',
    shortName: 'Axis MF',
    foundedYear: 2009,
    headquarters: 'Mumbai, Maharashtra',
    ceoName: 'B. Gopkumar',
    totalAUM: 250000,
    numberOfSchemes: 65,
    website: 'https://www.axismf.com',
    isActive: true,
  },
]

const mfs: MfSeed[] = [
  {
    slug: 'hdfc-mid-cap-opportunities-fund-direct-growth',
    schemeName: 'HDFC Mid-Cap Opportunities Fund – Direct Plan – Growth',
    schemeCode: '118989',
    status: 'active',
    amcSlug: 'hdfc-asset-management-company-ltd',
    category: 'equity_mid_cap',
    planType: 'direct',
    optionType: 'growth',
    inceptionDate: '2007-06-25',
    benchmarkIndex: 'NIFTY MidCap 150 TRI',
    nav: 150.45,
    returns1Y: 18,
    returns3Y: 22,
    returns5Y: 19,
    returnsSinceInception: 16,
    aum: 50000,
    expenseRatio: 0.78,
    minSIPAmount: 500,
    minLumpsumAmount: 5000,
    riskometer: 'very_high',
    shortPitch:
      'Actively managed mid-cap equity fund with a long track record.',
    whyInvest: [
      { text: 'Established mid-cap fund with seasoned manager.' },
      { text: 'Diversified across growth and value mid-cap names.' },
    ],
    risks: [
      {
        text: 'Mid-cap equities can be volatile; drawdowns of 30-40% are possible in down cycles.',
        severity: 'high',
      },
      {
        text: 'Concentration risk if a single sector underperforms.',
        severity: 'medium',
      },
    ],
  },
  {
    slug: 'hdfc-liquid-fund-direct-growth',
    schemeName: 'HDFC Liquid Fund – Direct Plan – Growth',
    schemeCode: '118980',
    status: 'active',
    amcSlug: 'hdfc-asset-management-company-ltd',
    category: 'debt_liquid',
    planType: 'direct',
    optionType: 'growth',
    inceptionDate: '2000-10-17',
    benchmarkIndex: 'NIFTY Liquid Index B-I',
    nav: 4500.12,
    returns1Y: 7,
    returns3Y: 6.5,
    returns5Y: 5.8,
    returnsSinceInception: 7.1,
    aum: 65000,
    expenseRatio: 0.2,
    minLumpsumAmount: 5000,
    minSIPAmount: 500,
    riskometer: 'low',
    shortPitch:
      'Short-duration debt fund for parking surplus cash with overnight liquidity.',
    whyInvest: [
      { text: 'Low duration risk; minimal price volatility.' },
      { text: 'Suitable for emergency funds and idle cash.' },
    ],
    risks: [
      {
        text: 'Returns can fall during sharp rate-cut cycles.',
        severity: 'low',
      },
      {
        text: 'Credit risk on underlying short-term papers, however small.',
        severity: 'low',
      },
    ],
  },
  {
    slug: 'icici-prudential-balanced-advantage-fund-direct-growth',
    schemeName: 'ICICI Prudential Balanced Advantage Fund – Direct Plan – Growth',
    schemeCode: '120586',
    status: 'active',
    amcSlug: 'icici-prudential-asset-management-company-ltd',
    category: 'hybrid_balanced',
    planType: 'direct',
    optionType: 'growth',
    inceptionDate: '2006-12-30',
    benchmarkIndex: 'NIFTY 50 Hybrid Composite Debt 50:50 Index',
    nav: 70.22,
    returns1Y: 12,
    returns3Y: 14,
    returns5Y: 11.5,
    returnsSinceInception: 12.4,
    aum: 60000,
    expenseRatio: 0.98,
    minSIPAmount: 100,
    minLumpsumAmount: 5000,
    riskometer: 'moderately_high',
    shortPitch:
      'Dynamic asset allocation between equity and debt based on valuation models.',
    whyInvest: [
      { text: 'Reduced equity volatility via tactical debt allocation.' },
      { text: 'Long-running flagship hybrid scheme.' },
    ],
    risks: [
      {
        text: 'Equity component still exposes capital to market drawdowns.',
        severity: 'medium',
      },
      {
        text: 'Model-driven asset switches may underperform a strong directional market.',
        severity: 'medium',
      },
    ],
  },
  {
    slug: 'sbi-bluechip-fund-direct-growth',
    schemeName: 'SBI Bluechip Fund – Direct Plan – Growth',
    schemeCode: '119598',
    status: 'active',
    amcSlug: 'sbi-funds-management-ltd',
    category: 'equity_large_cap',
    planType: 'direct',
    optionType: 'growth',
    inceptionDate: '2006-02-14',
    benchmarkIndex: 'BSE 100 TRI',
    nav: 92.4,
    returns1Y: 14,
    returns3Y: 15.2,
    returns5Y: 13.4,
    returnsSinceInception: 12.5,
    aum: 50500,
    expenseRatio: 0.86,
    minSIPAmount: 500,
    minLumpsumAmount: 5000,
    riskometer: 'very_high',
    shortPitch:
      'Diversified large-cap equity fund anchored in BSE-100 universe leaders.',
    whyInvest: [
      { text: 'Established large-cap fund with two-decade track record.' },
      { text: 'Lower expense ratio than typical actively-managed peers.' },
    ],
    risks: [
      {
        text: 'Equity drawdowns of 25-35% possible during bear cycles.',
        severity: 'high',
      },
      {
        text: 'Benchmark-hugging behaviour limits outperformance vs index funds.',
        severity: 'medium',
      },
    ],
  },
  {
    slug: 'uti-nifty-50-index-fund-direct-growth',
    schemeName: 'UTI Nifty 50 Index Fund – Direct Plan – Growth',
    schemeCode: '120716',
    status: 'active',
    amcSlug: 'uti-asset-management-company-ltd',
    category: 'equity_index',
    planType: 'direct',
    optionType: 'growth',
    inceptionDate: '2013-03-20',
    benchmarkIndex: 'NIFTY 50 TRI',
    nav: 165.8,
    returns1Y: 13.2,
    returns3Y: 14.6,
    returns5Y: 13.1,
    returnsSinceInception: 12.8,
    aum: 23000,
    expenseRatio: 0.21,
    minSIPAmount: 500,
    minLumpsumAmount: 5000,
    riskometer: 'very_high',
    shortPitch:
      'Passive Nifty 50 index fund — lowest-cost large-cap exposure in this slate.',
    whyInvest: [
      { text: 'Expense ratio of 0.21% — among the lowest for index exposure.' },
      { text: 'Tracks Nifty 50 TRI; minimal manager risk.' },
    ],
    risks: [
      {
        text: 'No downside protection — fund moves 1:1 with the index.',
        severity: 'high',
      },
      {
        text: 'Tracking error vs benchmark, however small.',
        severity: 'low',
      },
    ],
  },
  {
    slug: 'axis-long-duration-debt-fund-direct-growth',
    schemeName: 'Axis Long Duration Debt Fund – Direct Plan – Growth',
    schemeCode: '152334',
    status: 'active',
    amcSlug: 'axis-asset-management-company-ltd',
    category: 'debt_long_duration',
    planType: 'direct',
    optionType: 'growth',
    inceptionDate: '2022-12-15',
    benchmarkIndex: 'CRISIL Long Duration Debt Index',
    nav: 11.6,
    returns1Y: 9.4,
    returns3Y: 8.8,
    returnsSinceInception: 9.0,
    aum: 1850,
    expenseRatio: 0.32,
    minSIPAmount: 500,
    minLumpsumAmount: 5000,
    riskometer: 'moderate',
    shortPitch:
      'Long-duration debt fund — sensitive to interest-rate moves, suited for falling-rate views.',
    whyInvest: [
      { text: 'Captures capital appreciation if interest rates decline.' },
      { text: 'High-quality sovereign and AAA holdings.' },
    ],
    risks: [
      {
        text: 'Long modified duration — NAV can drop sharply if rates rise.',
        severity: 'high',
      },
      {
        text: 'Indexation benefit on capital gains no longer applies post-Apr 2023.',
        severity: 'medium',
      },
    ],
  },
]

async function seedMFs() {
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
  const create = payload.create as (args: any) => Promise<{ id: string | number }>

  const amcIdBySlug = new Map<string, string | number>()

  for (const amc of amcs) {
    const existing = await payload.find({
      collection: 'amcs',
      where: { slug: { equals: amc.slug } },
      limit: 1,
    })
    if (existing.totalDocs > 0 && existing.docs[0]) {
      amcIdBySlug.set(amc.slug, existing.docs[0].id)
      logger.info({ slug: amc.slug }, 'AMC already exists, reusing.')
      continue
    }
    const created = await create({ collection: 'amcs', data: amc })
    amcIdBySlug.set(amc.slug, created.id)
    logger.info({ slug: amc.slug, id: created.id }, 'AMC seeded.')
  }

  for (const mf of mfs) {
    const existing = await payload.find({
      collection: 'mutual-funds',
      where: { slug: { equals: mf.slug } },
      limit: 1,
    })
    if (existing.totalDocs > 0) {
      logger.info({ slug: mf.slug }, 'Mutual fund already exists, skipping.')
      continue
    }
    const amcId = amcIdBySlug.get(mf.amcSlug)
    if (!amcId) {
      logger.error(
        { slug: mf.slug, amcSlug: mf.amcSlug },
        'AMC not found for MF; skipping.',
      )
      continue
    }
    const { amcSlug: _drop, ...payloadData } = mf
    void _drop
    const created = await create({
      collection: 'mutual-funds',
      data: { ...payloadData, amc: amcId },
    })
    logger.info(
      { slug: mf.slug, id: created.id, amcId },
      'Mutual fund seeded.',
    )
  }

  // Showcase tags
  async function ensureTag(slug: string, name: string, appliesTo: string, sortOrder: number) {
    const found = await payload.find({
      collection: 'tags',
      where: { slug: { equals: slug } },
      limit: 1,
    })
    if (found.totalDocs > 0 && found.docs[0]) return found.docs[0].id
    const c = await create({
      collection: 'tags',
      data: { slug, name, appliesTo, sortOrder },
    })
    return c.id
  }

  const popularTagId = await ensureTag(
    'popular-mfs',
    'Popular MFs',
    'mutual_funds',
    20,
  )
  const featuredTagId = await ensureTag('featured', 'Featured', 'all', 10)

  async function applyTag(slug: string, tagId: string | number) {
    const found = await payload.find({
      collection: 'mutual-funds',
      where: { slug: { equals: slug } },
      limit: 1,
    })
    if (found.totalDocs === 0 || !found.docs[0]) return
    const current = (found.docs[0].tags as Array<{ id?: string | number } | string | number> | undefined) ?? []
    const ids = current
      .map((t) => (typeof t === 'object' && t ? t.id : t))
      .filter((id): id is string | number => id !== undefined)
    if (ids.includes(tagId)) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (payload.update as (a: any) => Promise<unknown>)({
      collection: 'mutual-funds',
      id: found.docs[0].id,
      data: { tags: [...ids, tagId] },
      overrideAccess: true,
    })
    logger.info({ slug, tagId }, 'Applied tag to MF.')
  }

  await applyTag('hdfc-mid-cap-opportunities-fund-direct-growth', popularTagId)
  await applyTag('hdfc-liquid-fund-direct-growth', featuredTagId)

  logger.info(
    { amcs: amcs.length, mfs: mfs.length },
    'Mutual fund seed complete.',
  )
  process.exit(0)
}

seedMFs().catch((err) => {
  logger.error({ err }, 'MF seed failed.')
  process.exit(1)
})
