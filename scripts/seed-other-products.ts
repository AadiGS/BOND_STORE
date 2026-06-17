import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

type ProductSeed = Record<string, unknown> & {
  slug: string
  title: string
}

const products: ProductSeed[] = [
  {
    slug: 'state-bank-of-india-fixed-deposit',
    title: 'State Bank of India Fixed Deposit',
    status: 'active',
    productCategory: 'fixed_deposit',
    provider: {
      providerName: 'State Bank of India',
      providerType: 'Bank',
      providerWebsite: 'https://sbi.co.in',
    },
    keyFacts: [
      { label: 'Interest Rate', value: 'Indicative 7.0% p.a. for 1-3 years', sortOrder: 10 },
      { label: 'Min Investment', value: '₹1,000', sortOrder: 20 },
      { label: 'Max Investment', value: 'Up to ₹2 Crore (per FD)', sortOrder: 30 },
      { label: 'Tenure', value: '7 days to 10 years', sortOrder: 40 },
      { label: 'Interest Payout', value: 'Monthly / Quarterly / On Maturity', sortOrder: 50 },
      { label: 'Premature Withdrawal', value: 'Allowed with applicable penalty', sortOrder: 60 },
    ],
    shortPitch: 'Standard fixed deposit from India\'s largest public-sector bank.',
    whyConsider: [
      { text: 'Flexible tenures and interest-payout options.' },
      { text: 'Premature withdrawal allowed with applicable penalty.' },
    ],
    importantNotes: [
      {
        text: 'Interest is fully taxable as per the depositor\'s income tax slab.',
        severity: 'warning',
      },
      {
        text: 'DICGC insurance covers up to ₹5 lakh per depositor per bank, including principal and interest. Deposits above this limit are not insured.',
        severity: 'info',
      },
    ],
    ctaLabel: 'Enquire Now',
    ctaLink: '/enquire',
  },
  {
    slug: 'pre-ipo-equity-sample',
    title: 'Pre-IPO Equity – Late-Stage Sample',
    status: 'active',
    productCategory: 'pre_ipo_equity',
    provider: {
      providerName: 'Various private-market intermediaries',
      providerType: 'Broker / Intermediary',
    },
    keyFacts: [
      { label: 'Valuation', value: 'Indicative; varies per round', sortOrder: 10 },
      { label: 'Min Ticket Size', value: '₹25 Lakh', sortOrder: 20 },
      { label: 'Lock-in', value: 'Until IPO (typically 6-24 months)', sortOrder: 30 },
      { label: 'Liquidity', value: 'Illiquid; secondary exit only via broker', sortOrder: 40 },
      { label: 'Settlement', value: 'Offline, KYC required', sortOrder: 50 },
    ],
    shortPitch: 'Access to late-stage private equity ahead of public listing.',
    whyConsider: [
      { text: 'Potential to participate in growth before public listing.' },
      { text: 'Diversification across asset classes.' },
    ],
    importantNotes: [
      {
        text: 'Highly illiquid. Investment may be locked for several years; no guarantee of IPO.',
        severity: 'critical',
      },
      {
        text: 'Valuations are private and indicative; mark-to-market is not standardized.',
        severity: 'warning',
      },
      {
        text: 'Suitable only for HNI / accredited investors with capacity for loss of capital.',
        severity: 'warning',
      },
    ],
    ctaLabel: 'Enquire Now',
    ctaLink: '/enquire',
  },
  {
    slug: 'term-life-insurance-sample',
    title: 'Term Life Insurance – Sample Plan',
    status: 'active',
    productCategory: 'life_insurance',
    provider: {
      providerName: 'Partnered Life Insurer',
      providerType: 'Life Insurer',
    },
    keyFacts: [
      { label: 'Sum Assured', value: 'Up to ₹2 Crore', sortOrder: 10 },
      { label: 'Entry Age', value: '18-65 years', sortOrder: 20 },
      { label: 'Policy Term', value: '5-30 years', sortOrder: 30 },
      { label: 'Indicative Premium', value: 'Starting ₹500/month (30-year-old, non-smoker)', sortOrder: 40 },
      { label: 'Premium Payment Term', value: 'Regular / Limited / Single', sortOrder: 50 },
      { label: 'Riders Available', value: 'Critical Illness, Accidental Death, Waiver of Premium', sortOrder: 60 },
    ],
    shortPitch: 'Pure protection cover at indicative premium starting ₹500/month.',
    whyConsider: [
      { text: 'Income replacement for dependents in case of unfortunate event.' },
      { text: 'High coverage at low cost compared to investment-linked plans.' },
    ],
    importantNotes: [
      {
        text: 'Suicide exclusion typically applies for the first 12 months of the policy.',
        severity: 'warning',
      },
      {
        text: 'Pre-existing medical conditions must be disclosed at proposal stage; non-disclosure can lead to claim repudiation.',
        severity: 'critical',
      },
      {
        text: 'Indicative premium quoted is for a healthy non-smoker; actual premium varies with health and lifestyle declarations.',
        severity: 'info',
      },
    ],
    ctaLabel: 'Enquire Now',
    ctaLink: '/enquire',
  },
  {
    slug: 'home-loan-sample',
    title: 'Home Loan – Sample Offer',
    status: 'active',
    productCategory: 'loan_home',
    provider: {
      providerName: 'Partnered Bank',
      providerType: 'Bank',
    },
    keyFacts: [
      { label: 'Interest Rate', value: 'Indicative 8.5% p.a. (floating, linked to repo)', sortOrder: 10 },
      { label: 'Loan Amount', value: 'Up to ₹5 Crore', sortOrder: 20 },
      { label: 'Tenure', value: 'Up to 30 years', sortOrder: 30 },
      { label: 'Processing Fee', value: '0.5% of loan amount + GST', sortOrder: 40 },
      { label: 'Foreclosure Charges', value: 'NIL on floating-rate loans (RBI mandate)', sortOrder: 50 },
    ],
    shortPitch: 'Home loan at indicative 8.5% p.a. with flexible tenure up to 30 years.',
    whyConsider: [
      { text: 'Tax benefits under Section 80C (principal) and Section 24 (interest).' },
      { text: 'Long tenure keeps monthly EMI manageable.' },
    ],
    importantNotes: [
      {
        text: 'Interest rates are floating and reset periodically as the repo rate changes; EMIs may increase.',
        severity: 'warning',
      },
      {
        text: 'Final rate, eligibility, and approval are at the lender\'s discretion based on credit and income assessment.',
        severity: 'info',
      },
    ],
    ctaLabel: 'Enquire Now',
    ctaLink: '/enquire',
  },
]

async function seedOtherProducts() {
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

  for (const product of products) {
    const existing = await payload.find({
      collection: 'other-products',
      where: { slug: { equals: product.slug } },
      limit: 1,
    })
    if (existing.totalDocs > 0) {
      logger.info(
        { slug: product.slug },
        'Other product already exists, skipping.',
      )
      continue
    }
    const created = await create({ collection: 'other-products', data: product })
    logger.info(
      { slug: product.slug, title: product.title, id: created.id },
      'Other product seeded.',
    )
  }

  // Showcase tag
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

  const featuredTagId = await ensureTag('featured', 'Featured', 'all', 10)

  async function applyTag(slug: string, tagId: string | number) {
    const found = await payload.find({
      collection: 'other-products',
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
      collection: 'other-products',
      id: found.docs[0].id,
      data: { tags: [...ids, tagId] },
      overrideAccess: true,
    })
    logger.info({ slug, tagId }, 'Applied tag to product.')
  }

  await applyTag('state-bank-of-india-fixed-deposit', featuredTagId)

  logger.info(
    { products: products.length },
    'Other products seed complete.',
  )
  process.exit(0)
}

seedOtherProducts().catch((err) => {
  logger.error({ err }, 'Other products seed failed.')
  process.exit(1)
})
