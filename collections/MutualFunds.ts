import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  Field,
  FieldHook,
} from 'payload'

import {
  canEditProducts,
  hiddenUnlessProducts,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks(
  'mutual-funds',
  (doc) => (doc?.schemeName as string) || (doc?.schemeCode as string),
  {
    afterChange: (doc) => ({
      paths: [
        doc?.slug ? `/mutual-funds/${doc.slug}` : null,
        '/mutual-funds',
        '/',
      ].filter((p): p is string => Boolean(p)),
    }),
    afterDelete: () => ({ paths: ['/mutual-funds', '/'] }),
  },
)
import { validateMaxLen } from '../globals/_validators'
import { logger } from '../lib/logger'
import { slugify } from '../lib/slugify'
import { truncateAtWord } from '../lib/text-utils'

const slugifyFromName: FieldHook = ({ value, siblingData }) => {
  if (typeof value === 'string' && value.length > 0) return slugify(value)
  const name = (siblingData as { schemeName?: string } | undefined)?.schemeName
  if (typeof name === 'string' && name.length > 0) return slugify(name)
  return value
}

const schemeStartsWithAmc = (
  schemeName: string,
  amcName: string,
  amcShortName?: string,
): boolean => {
  const lower = schemeName.toLowerCase()
  return (
    (!!amcShortName && lower.startsWith(amcShortName.toLowerCase())) ||
    lower.startsWith(amcName.toLowerCase())
  )
}

const humanizeMfCategory = (c?: string): string => {
  if (!c) return ''
  const map: Record<string, string> = {
    equity_large_cap: 'Equity – Large Cap',
    equity_mid_cap: 'Equity – Mid Cap',
    equity_small_cap: 'Equity – Small Cap',
    equity_multi_cap: 'Equity – Multi Cap',
    equity_flexi_cap: 'Equity – Flexi Cap',
    equity_elss: 'Equity – ELSS',
    equity_sectoral: 'Equity – Sectoral',
    equity_thematic: 'Equity – Thematic',
    hybrid_aggressive: 'Hybrid – Aggressive',
    hybrid_balanced: 'Hybrid – Balanced',
    hybrid_conservative: 'Hybrid – Conservative',
    debt_liquid: 'Debt – Liquid',
    debt_short_duration: 'Debt – Short Duration',
    debt_medium_duration: 'Debt – Medium Duration',
    debt_long_duration: 'Debt – Long Duration',
    debt_corporate_bond: 'Debt – Corporate Bond',
    debt_gilt: 'Debt – Gilt',
    debt_credit_risk: 'Debt – Credit Risk',
    index_fund: 'Index Fund',
    etf: 'ETF',
    fund_of_funds: 'Fund of Funds',
    solution_oriented_retirement: 'Solution-Oriented – Retirement',
    solution_oriented_children: "Solution-Oriented – Children's",
  }
  return map[c] ?? ''
}

const validateRisksNonEmpty = (value: unknown): string | true => {
  if (!Array.isArray(value) || value.length === 0) {
    return 'At least one risk factor is required.'
  }
  return true
}

type MFData = Record<string, unknown> & {
  schemeName?: string
  slug?: string
  category?: string
  nav?: number
  returns1Y?: number
  returns3Y?: number
  amc?: string | number | { id?: string | number; name?: string; shortName?: string }
  amcNameCached?: string
  metaTitle?: string
  metaDescription?: string
}

const extractAmcId = (
  amc: MFData['amc'],
): string | number | undefined => {
  if (typeof amc === 'string' || typeof amc === 'number') return amc
  if (amc && typeof amc === 'object') return amc.id
  return undefined
}

const beforeValidateMF: CollectionBeforeValidateHook = async ({ data, req }) => {
  if (!data) return data
  const d = data as MFData

  if (!d.slug && typeof d.schemeName === 'string') {
    d.slug = slugify(d.schemeName)
  }

  // Resolve AMC for cache + SEO.
  const amcId = extractAmcId(d.amc)
  let amcName: string | undefined
  let amcShortName: string | undefined
  if (amcId !== undefined) {
    if (
      typeof d.amc === 'object' &&
      d.amc !== null &&
      typeof d.amc.name === 'string'
    ) {
      amcName = d.amc.name
      amcShortName = d.amc.shortName
      d.amcNameCached = amcName
    } else {
      try {
        const amc = (await req.payload.findByID({
          collection: 'amcs',
          id: amcId,
          depth: 0,
        })) as { name?: string; shortName?: string }
        if (typeof amc?.name === 'string') {
          amcName = amc.name
          amcShortName = amc.shortName
          d.amcNameCached = amcName
        }
      } catch (err) {
        logger.warn(
          { err, amcId, schemeName: d.schemeName },
          'Failed to fetch AMC for MF cache; proceeding without update.',
        )
      }
    }
  }

  // Auto-generate SEO.
  if (!d.metaTitle && amcName && d.schemeName) {
    // If schemeName already starts with the AMC name (or shortName), don't
    // double-prefix the title.
    const titleBase = schemeStartsWithAmc(d.schemeName, amcName, amcShortName)
      ? d.schemeName
      : `${amcShortName || amcName} ${d.schemeName}`
    d.metaTitle = truncateAtWord(`${titleBase} – NAV, Returns & Details`, 60)
  }

  if (!d.metaDescription && amcName && d.schemeName) {
    const cat = humanizeMfCategory(d.category)
    const navPart =
      typeof d.nav === 'number' ? `indicative NAV ₹${d.nav}` : 'indicative NAV'
    const r1 =
      typeof d.returns1Y === 'number' ? `${d.returns1Y}% 1Y return` : ''
    const r3 = typeof d.returns3Y === 'number' ? `${d.returns3Y}% 3Y CAGR` : ''
    const returnsBits = [r1, r3].filter(Boolean).join(', ')
    const catPart = cat ? `${cat} fund with ` : 'Fund with '
    const full =
      `${d.schemeName} by ${amcName}. ${catPart}${navPart}` +
      (returnsBits ? `, ${returnsBits}` : '') +
      `. View portfolio, fund manager details, and risks.`
    d.metaDescription = truncateAtWord(full, 160)
  }

  return d
}

const logSaved: CollectionAfterChangeHook = ({ doc, operation }) => {
  const d = doc as {
    schemeName?: string
    schemeCode?: string
    id?: string | number
  }
  logger.info(
    {
      schemeName: d.schemeName,
      schemeCode: d.schemeCode,
      id: d.id,
      operation,
    },
    'Mutual fund saved.',
  )
  return doc
}

const logDeleted: CollectionAfterDeleteHook = ({ doc }) => {
  const d = doc as { schemeName?: string; id?: string | number }
  logger.info(
    { schemeName: d.schemeName, id: d.id },
    'Mutual fund deleted.',
  )
}

const basicsSection: Field[] = [
  {
    name: 'amc',
    type: 'relationship',
    relationTo: 'amcs',
    hasMany: false,
    required: true,
    filterOptions: { isActive: { equals: true } },
    admin: {
      description:
        "Pick from the AMCs master. If the AMC doesn't exist, create it in AMCs first.",
    },
  },
  {
    name: 'category',
    type: 'select',
    required: true,
    options: [
      { label: 'Equity – Large Cap', value: 'equity_large_cap' },
      { label: 'Equity – Mid Cap', value: 'equity_mid_cap' },
      { label: 'Equity – Small Cap', value: 'equity_small_cap' },
      { label: 'Equity – Multi Cap', value: 'equity_multi_cap' },
      { label: 'Equity – Flexi Cap', value: 'equity_flexi_cap' },
      { label: 'Equity – ELSS', value: 'equity_elss' },
      { label: 'Equity – Sectoral', value: 'equity_sectoral' },
      { label: 'Equity – Thematic', value: 'equity_thematic' },
      { label: 'Hybrid – Aggressive', value: 'hybrid_aggressive' },
      { label: 'Hybrid – Balanced', value: 'hybrid_balanced' },
      { label: 'Hybrid – Conservative', value: 'hybrid_conservative' },
      { label: 'Debt – Liquid', value: 'debt_liquid' },
      { label: 'Debt – Short Duration', value: 'debt_short_duration' },
      { label: 'Debt – Medium Duration', value: 'debt_medium_duration' },
      { label: 'Debt – Long Duration', value: 'debt_long_duration' },
      { label: 'Debt – Corporate Bond', value: 'debt_corporate_bond' },
      { label: 'Debt – Gilt', value: 'debt_gilt' },
      { label: 'Debt – Credit Risk', value: 'debt_credit_risk' },
      { label: 'Index Fund', value: 'index_fund' },
      { label: 'ETF', value: 'etf' },
      { label: 'Fund of Funds', value: 'fund_of_funds' },
      { label: 'Solution-Oriented – Retirement', value: 'solution_oriented_retirement' },
      { label: "Solution-Oriented – Children's", value: 'solution_oriented_children' },
    ],
  },
  {
    name: 'subCategory',
    type: 'text',
    admin: {
      description:
        "Free text for further classification e.g. 'Large & Mid Cap', 'Banking & PSU'.",
    },
  },
  {
    name: 'planType',
    type: 'select',
    required: true,
    defaultValue: 'direct',
    options: [
      { label: 'Direct', value: 'direct' },
      { label: 'Regular', value: 'regular' },
    ],
  },
  {
    name: 'optionType',
    type: 'select',
    required: true,
    defaultValue: 'growth',
    options: [
      { label: 'Growth', value: 'growth' },
      { label: 'IDCW Payout', value: 'idcw_payout' },
      { label: 'IDCW Reinvestment', value: 'idcw_reinvestment' },
    ],
  },
  { name: 'inceptionDate', type: 'date' },
  {
    name: 'benchmarkIndex',
    type: 'text',
    admin: { description: "e.g. 'NIFTY MidCap 150 TRI'" },
  },
]

const navPerfSection: Field[] = [
  {
    name: 'nav',
    label: 'NAV',
    type: 'number',
    admin: {
      description:
        'Indicative NAV in INR. Historical data; check AMFI for live NAV.',
    },
  },
  {
    name: 'navAsOf',
    label: 'NAV as of',
    type: 'date',
    admin: { description: 'Date the indicative NAV is sourced from.' },
  },
  {
    name: 'returns1Y',
    label: 'Returns – 1 Year (%)',
    type: 'number',
    admin: {
      description:
        'Indicative 1-year return (%). Historical, not indicative of future performance.',
    },
  },
  {
    name: 'returns3Y',
    label: 'Returns – 3 Year CAGR (%)',
    type: 'number',
    admin: {
      description:
        'Indicative 3-year CAGR (%). Historical, not indicative of future performance.',
    },
  },
  {
    name: 'returns5Y',
    label: 'Returns – 5 Year CAGR (%)',
    type: 'number',
    admin: {
      description:
        'Indicative 5-year CAGR (%). Historical, not indicative of future performance.',
    },
  },
  {
    name: 'returnsSinceInception',
    label: 'Returns – Since Inception CAGR (%)',
    type: 'number',
    admin: {
      description:
        'Indicative CAGR since inception (%). Historical, not indicative of future performance.',
    },
  },
  {
    name: 'aum',
    label: 'AUM (INR Cr)',
    type: 'number',
    admin: {
      description: 'Scheme AUM in INR Crore. Indicative, as of stated date.',
    },
  },
  { name: 'aumAsOf', label: 'AUM as of', type: 'date' },
  {
    name: 'expenseRatio',
    label: 'Expense Ratio (%)',
    type: 'number',
    admin: { description: 'Total Expense Ratio (%). Indicative.' },
  },
  { name: 'expenseRatioAsOf', label: 'Expense Ratio as of', type: 'date' },
  {
    name: 'exitLoad',
    type: 'text',
    admin: {
      description:
        "Free text describing the exit load structure. e.g. '1% if redeemed within 1 year, NIL after.'",
    },
  },
]

const investmentSection: Field[] = [
  { name: 'minSIPAmount', label: 'Min SIP Amount (INR)', type: 'number', defaultValue: 500 },
  {
    name: 'minSIPMultiplier',
    label: 'Min SIP Multiplier (INR)',
    type: 'number',
    defaultValue: 100,
    admin: {
      description:
        'SIP amount must be in multiples of this above the minimum. e.g. min 500, multiplier 100 means 500, 600, 700... are valid.',
    },
  },
  {
    name: 'minLumpsumAmount',
    label: 'Min Lumpsum Amount (INR)',
    type: 'number',
    defaultValue: 5000,
  },
  {
    name: 'minLumpsumMultiplier',
    label: 'Min Lumpsum Multiplier (INR)',
    type: 'number',
    defaultValue: 1,
    admin: {
      description:
        'Most funds accept any amount above minimum, so default 1.',
    },
  },
  {
    name: 'minAdditionalPurchase',
    label: 'Min Additional Purchase (INR)',
    type: 'number',
    defaultValue: 1000,
  },
  {
    name: 'minRedemption',
    label: 'Min Redemption (INR)',
    type: 'number',
    defaultValue: 1000,
    admin: { description: 'Minimum redemption amount in INR.' },
  },
  {
    name: 'minRedemptionUnits',
    type: 'number',
    defaultValue: 1,
    admin: {
      description:
        'Minimum redemption in units. Some funds use units instead of amount.',
    },
  },
]

const riskSection: Field[] = [
  {
    name: 'riskometer',
    type: 'select',
    required: true,
    options: [
      { label: 'Low', value: 'low' },
      { label: 'Low to Moderate', value: 'low_to_moderate' },
      { label: 'Moderate', value: 'moderate' },
      { label: 'Moderately High', value: 'moderately_high' },
      { label: 'High', value: 'high' },
      { label: 'Very High', value: 'very_high' },
    ],
    admin: {
      description: 'SEBI Riskometer rating as of latest scheme document.',
    },
  },
  { name: 'riskometerAsOf', label: 'Riskometer as of', type: 'date' },
  {
    name: 'standardDeviation',
    label: 'Standard Deviation (%)',
    type: 'number',
    admin: {
      description:
        'Indicative annualized standard deviation (%). Historical.',
    },
  },
  { name: 'sharpeRatio', type: 'number' },
  { name: 'beta', type: 'number' },
]

const fundManagersSection: Field[] = [
  {
    name: 'fundManagers',
    type: 'array',
    maxRows: 4,
    labels: { singular: 'Fund Manager', plural: 'Fund Managers' },
    fields: [
      { name: 'name', type: 'text', required: true },
      {
        name: 'tenureInThisFund',
        type: 'text',
        admin: { description: "e.g. 'Since March 2018'" },
      },
      {
        name: 'experience',
        type: 'text',
        admin: { description: "e.g. '20+ years in equity markets'" },
      },
      { name: 'photo', type: 'upload', relationTo: 'media' },
    ],
  },
]

const contentSection: Field[] = [
  {
    name: 'shortPitch',
    type: 'text',
    validate: validateMaxLen(200),
    admin: { description: 'One-line tagline for cards. Hard cap at 200 chars.' },
  },
  {
    name: 'whyInvest',
    type: 'array',
    maxRows: 6,
    labels: { singular: 'Reason', plural: 'Why invest' },
    fields: [
      { name: 'text', type: 'text', required: true },
      { name: 'icon', type: 'text', admin: { description: 'Lucide icon name.' } },
    ],
  },
  {
    name: 'risks',
    type: 'array',
    minRows: 1,
    maxRows: 8,
    labels: { singular: 'Risk factor', plural: 'Risk factors' },
    validate: validateRisksNonEmpty,
    admin: { description: 'At least one risk factor is required.' },
    fields: [
      { name: 'text', type: 'text', required: true },
      {
        name: 'severity',
        type: 'select',
        required: true,
        defaultValue: 'medium',
        options: [
          { label: 'Low', value: 'low' },
          { label: 'Medium', value: 'medium' },
          { label: 'High', value: 'high' },
        ],
      },
    ],
  },
  { name: 'description', type: 'richText' },
  {
    name: 'portfolioHighlights',
    type: 'array',
    maxRows: 10,
    labels: { singular: 'Highlight', plural: 'Portfolio highlights' },
    admin: {
      description:
        "e.g. label='Top Holding' value='Reliance Industries (8.2%)' or label='Equity Allocation' value='65%'",
    },
    fields: [
      { name: 'label', type: 'text', required: true },
      { name: 'value', type: 'text', required: true },
      { name: 'asOf', type: 'date' },
    ],
  },
  {
    name: 'topHoldings',
    type: 'array',
    maxRows: 15,
    labels: { singular: 'Holding', plural: 'Top Holdings' },
    fields: [
      { name: 'instrumentName', type: 'text', required: true },
      {
        name: 'allocation',
        type: 'number',
        admin: { description: '% of portfolio' },
      },
      { name: 'sector', type: 'text' },
      { name: 'asOf', type: 'date' },
    ],
  },
  {
    name: 'mfFAQs',
    type: 'array',
    maxRows: 12,
    labels: { singular: 'FAQ', plural: 'MF FAQs' },
    fields: [
      { name: 'question', type: 'text', required: true },
      { name: 'answer', type: 'richText', required: true },
    ],
  },
  {
    name: 'attachments',
    type: 'array',
    maxRows: 10,
    labels: { singular: 'Attachment', plural: 'Attachments' },
    fields: [
      { name: 'file', type: 'upload', relationTo: 'media', required: true },
      { name: 'label', type: 'text', required: true },
      { name: 'sortOrder', type: 'number', defaultValue: 100 },
    ],
  },
]

const displaySeoSection: Field[] = [
  {
    name: 'tags',
    type: 'relationship',
    relationTo: 'tags',
    hasMany: true,
    filterOptions: { appliesTo: { in: ['mutual_funds', 'all'] } },
  },
  {
    name: 'badges',
    type: 'relationship',
    relationTo: 'badges',
    hasMany: true,
    filterOptions: { appliesTo: { in: ['mutual_funds', 'all'] } },
  },
  { name: 'featuredOnHomepage', type: 'checkbox', defaultValue: false },
  { name: 'cardImage', type: 'upload', relationTo: 'media' },
  { name: 'bannerImage', type: 'upload', relationTo: 'media' },
  { name: 'listingPriority', type: 'number', defaultValue: 100 },
  {
    name: 'metaTitle',
    type: 'text',
    validate: validateMaxLen(60),
    admin: { description: 'Auto-generated. Override if needed. Hard cap 60 chars.' },
  },
  {
    name: 'metaDescription',
    type: 'textarea',
    validate: validateMaxLen(160),
    admin: { description: 'Auto-generated. Override if needed. Hard cap 160 chars.' },
  },
  { name: 'ogImage', type: 'upload', relationTo: 'media' },
  { name: 'noIndex', type: 'checkbox', defaultValue: false },
]

export const MutualFunds: CollectionConfig = {
  slug: 'mutual-funds',
  labels: { singular: 'Mutual Fund', plural: 'Mutual Funds' },
  access: {
    read: readPublic,
    create: canEditProducts,
    update: canEditProducts,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessProducts,
    useAsTitle: 'schemeName',
    defaultColumns: [
      'schemeName',
      'amcNameCached',
      'category',
      'returns1Y',
      'returns3Y',
      'aum',
      'status',
    ],
    listSearchableFields: ['schemeName', 'slug', 'schemeCode', 'amcNameCached'],
    group: 'Catalog',
    description:
      'Mutual fund schemes catalog. NAV, AUM, expense ratio and returns are indicative/historical — past performance is not indicative of future returns.',
  },
  hooks: {
    beforeValidate: [beforeValidateMF],
    afterChange: [logSaved, audit.afterChange],
    afterDelete: [logDeleted, audit.afterDelete],
  },
  fields: [
    {
      name: 'schemeName',
      type: 'text',
      required: true,
      admin: {
        description:
          "Full scheme name e.g. 'HDFC Mid-Cap Opportunities Fund - Direct Plan - Growth'",
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: { beforeChange: [slugifyFromName] },
      admin: { description: 'Auto-generated from scheme name on save.' },
    },
    {
      name: 'schemeCode',
      type: 'text',
      unique: true,
      admin: {
        description:
          'AMFI scheme code. Optional but recommended for accurate tracking.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Closed for Subscription', value: 'closed_for_subscription' },
        { label: 'Discontinued', value: 'discontinued' },
      ],
    },
    {
      name: 'amcNameCached',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description:
          'Auto-synced from the related AMC. Used for list search and frontend rendering. Do not edit manually.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        { label: 'Basics', fields: basicsSection },
        {
          label: 'NAV & Performance',
          description:
            'All NAV, AUM, expense ratio and return values are indicative and historical. Past performance is not indicative of future returns.',
          fields: navPerfSection,
        },
        { label: 'Investment', fields: investmentSection },
        { label: 'Risk & Riskometer', fields: riskSection },
        { label: 'Fund Manager(s)', fields: fundManagersSection },
        { label: 'Content', fields: contentSection },
        { label: 'Display & SEO', fields: displaySeoSection },
      ],
    },
  ],
}

export default MutualFunds
