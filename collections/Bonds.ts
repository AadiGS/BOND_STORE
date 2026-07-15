import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  Field,
} from 'payload'

import {
  canEditProducts,
  hiddenUnlessProducts,
  readPublic,
  superAdminOnly,
} from '../access'
import { createAuditHooks } from '../lib/audit-hooks'

const audit = createAuditHooks(
  'bonds',
  (doc) => (doc?.displayName as string) || (doc?.isin as string),
  {
    // Slug page + listing + homepage (featured row). '/' is always safe to
    // include; revalidating it is cheap and covers homepage featured cards.
    afterChange: (doc) => ({
      paths: [
        doc?.slug ? `/bonds/${doc.slug}` : null,
        '/bonds',
        '/',
      ].filter((p): p is string => Boolean(p)),
    }),
    afterDelete: () => ({ paths: ['/bonds', '/'] }),
  },
)
import { validateMaxLen } from '../globals/_validators'
import {
  calculateAccruedInterest,
  calculateCumulativeYTM,
  calculateCurrentYield,
  calculateYTM,
  daysToNextCoupon,
  type CouponFrequency,
} from '../lib/bond-math'
import { logger } from '../lib/logger'
import { slugify } from '../lib/slugify'
import { truncateAtWord } from '../lib/text-utils'

const ISIN_RE = /^[A-Z]{2}[A-Z0-9]{9}\d$/
const ALLOWED_LISTINGS = ['nse', 'bse', 'both'] as const

const validateIsin = (value: unknown): string | true => {
  if (typeof value !== 'string' || value.length === 0) return 'ISIN is required.'
  if (!ISIN_RE.test(value)) {
    return 'ISIN must be 12 characters: 2 letters followed by 10 alphanumeric, last must be a digit.'
  }
  return true
}

const validateFutureDate = (value: unknown): string | true => {
  if (!value) return 'Maturity date is required.'
  const d = new Date(value as string | Date)
  if (Number.isNaN(d.getTime())) return 'Invalid date.'
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (d.getTime() <= today.getTime()) return 'Maturity date must be in the future.'
  return true
}

const daysBetween = (from: Date, to: Date): number => {
  const a = new Date(from)
  a.setHours(0, 0, 0, 0)
  const b = new Date(to)
  b.setHours(0, 0, 0, 0)
  return Math.max(0, Math.floor((b.getTime() - a.getTime()) / 86_400_000))
}

const bucketForDays = (
  days: number,
): 'ultra_short' | 'short' | 'medium' | 'long' => {
  if (days < 90) return 'ultra_short'
  if (days < 1095) return 'short'
  if (days < 2555) return 'medium'
  return 'long'
}

type BondData = Record<string, unknown> & {
  isin?: string
  displayName?: string
  slug?: string
  pricePerBond?: number
  faceValue?: number
  maturityValue?: number
  couponRate?: number
  payoutStructure?: string
  payoutFrequency?: CouponFrequency
  compoundingFrequency?: string
  minOrderQty?: number
  minOrderValue?: number
  priceAsOf?: string | Date
  issueDate?: string | Date
  maturityDate?: string | Date
  settlementDate?: string | Date
  firstCouponDate?: string | Date
  ytmComputed?: number | null
  currentYieldComputed?: number | null
  accruedInterestComputed?: number | null
  daysToNextCouponComputed?: number | null
  nextCouponDateComputed?: string | Date | null
  tenureRemainingDays?: number
  tenureBucket?: 'ultra_short' | 'short' | 'medium' | 'long' | ''
  securityType?: 'secured' | 'unsecured'
  assetCoverRatio?: number
  listing?: string
  creditRating?: string
  ratingAgency?: string
  issuer?: string | number | { id?: string | number; name?: string }
  issuerNameCached?: string
  metaTitle?: string
  metaDescription?: string
}

const FREQUENCY_MONTHS: Record<CouponFrequency, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  annual: 12,
}

const addCalendarMonths = (d: Date, months: number): Date => {
  const out = new Date(d)
  const day = out.getDate()
  out.setDate(1)
  out.setMonth(out.getMonth() + months)
  const lastDay = new Date(out.getFullYear(), out.getMonth() + 1, 0).getDate()
  out.setDate(Math.min(day, lastDay))
  return out
}

const humanizePayoutFrequency = (f?: string): string => {
  switch (f) {
    case 'monthly':
      return 'monthly'
    case 'quarterly':
      return 'quarterly'
    case 'semi_annual':
      return 'semi-annual'
    case 'annual':
      return 'annual'
    default:
      return ''
  }
}

const extractIssuerId = (
  issuer: BondData['issuer'],
): string | number | undefined => {
  if (typeof issuer === 'string' || typeof issuer === 'number') return issuer
  if (issuer && typeof issuer === 'object') return issuer.id
  return undefined
}

const computeAutoFieldsAndValidate: CollectionBeforeValidateHook = async ({
  data,
  req,
}) => {
  if (!data) return data
  const d = data as BondData

  if (!d.slug && typeof d.displayName === 'string') {
    d.slug = slugify(d.displayName)
  }

  if (
    (d.minOrderValue === undefined || d.minOrderValue === null) &&
    typeof d.pricePerBond === 'number' &&
    typeof d.minOrderQty === 'number' &&
    d.pricePerBond > 0 &&
    d.minOrderQty > 0
  ) {
    d.minOrderValue = d.pricePerBond * d.minOrderQty
  }

  if (!d.priceAsOf) {
    d.priceAsOf = new Date().toISOString()
  }

  if (d.maturityDate) {
    const maturity = new Date(d.maturityDate as string | Date)
    if (!Number.isNaN(maturity.getTime())) {
      d.tenureRemainingDays = daysBetween(new Date(), maturity)
      if (!d.tenureBucket) {
        d.tenureBucket = bucketForDays(d.tenureRemainingDays)
      }
    }
  }

  if (
    d.listing &&
    !ALLOWED_LISTINGS.includes(d.listing as (typeof ALLOWED_LISTINGS)[number])
  ) {
    throw new Error(
      `Invalid listing value "${d.listing}". Only nse, bse, or both are permitted on this platform.`,
    )
  }

  if (d.securityType === 'secured' && !d.assetCoverRatio) {
    logger.warn(
      { isin: d.isin, displayName: d.displayName },
      'Bond is marked secured but assetCoverRatio is empty.',
    )
  }

  const issuerId = extractIssuerId(d.issuer)
  let resolvedIssuerName: string | undefined
  if (issuerId !== undefined) {
    if (
      typeof d.issuer === 'object' &&
      d.issuer !== null &&
      typeof d.issuer.name === 'string'
    ) {
      d.issuerNameCached = d.issuer.name
      resolvedIssuerName = d.issuer.name
    } else {
      try {
        const issuer = (await req.payload.findByID({
          collection: 'issuers',
          id: issuerId,
          depth: 0,
        })) as { name?: string }
        if (typeof issuer?.name === 'string') {
          d.issuerNameCached = issuer.name
          resolvedIssuerName = issuer.name
        }
      } catch (err) {
        logger.warn(
          { err, issuerId, isin: d.isin },
          'Failed to fetch issuer for name cache; proceeding without update.',
        )
      }
    }
  }

  // Default settlement to T+2 calendar days from today.
  if (!d.settlementDate) {
    const t2 = new Date()
    t2.setDate(t2.getDate() + 2)
    d.settlementDate = t2.toISOString()
  }

  // Derive firstCouponDate from issueDate + one period when missing.
  // Cumulative bonds have no scheduled coupon payouts (interest compounds
  // into the maturity value instead), so this doesn't apply to them either.
  if (
    d.payoutStructure !== 'zero_coupon' &&
    d.payoutStructure !== 'cumulative' &&
    !d.firstCouponDate &&
    d.issueDate &&
    d.payoutFrequency
  ) {
    const issueD = new Date(d.issueDate as string | Date)
    const months = FREQUENCY_MONTHS[d.payoutFrequency]
    if (!Number.isNaN(issueD.getTime()) && months) {
      d.firstCouponDate = addCalendarMonths(issueD, months).toISOString()
      logger.warn(
        { isin: d.isin, derivedFrom: 'issueDate + 1 period' },
        'firstCouponDate was empty; derived a default. Set it manually for accuracy.',
      )
    }
  }

  // Compute yields if inputs allow.
  const canComputeCoupon =
    typeof d.faceValue === 'number' &&
    typeof d.pricePerBond === 'number' &&
    typeof d.couponRate === 'number' &&
    d.payoutStructure === 'fixed_periodic' &&
    !!d.payoutFrequency &&
    !!d.settlementDate &&
    !!d.maturityDate
  // Zero-coupon AND cumulative bonds pay everything at redemption: the whole
  // return is a single terminal cashflow (the stated redemption / maturity
  // value), so YTM is purely price vs. that value and is INDEPENDENT of the
  // coupon rate. On a cumulative bond the coupon rate and compounding
  // frequency are contractual detail shown to the investor — never inputs to
  // the YTM (which is why we don't derive one from the other here).
  const canComputeAtMaturity =
    typeof d.faceValue === 'number' &&
    typeof d.pricePerBond === 'number' &&
    typeof d.maturityValue === 'number' &&
    (d.payoutStructure === 'zero_coupon' ||
      d.payoutStructure === 'cumulative') &&
    !!d.settlementDate &&
    !!d.maturityDate

  if (canComputeAtMaturity) {
    const settlement = new Date(d.settlementDate as string | Date)
    const maturity = new Date(d.maturityDate as string | Date)
    try {
      d.ytmComputed = Number(
        calculateCumulativeYTM({
          pricePerBond: d.pricePerBond!,
          maturityValue: d.maturityValue!,
          settlementDate: settlement,
          maturityDate: maturity,
        }).toFixed(4),
      )
    } catch (err) {
      logger.error(
        { err, isin: d.isin },
        'At-maturity (zero-coupon / cumulative) YTM computation failed; leaving ytmComputed null.',
      )
      d.ytmComputed = null
    }
    // No interim cashflows: there is no current yield, and interest is not
    // paid out along the way (it is realised only at redemption).
    d.currentYieldComputed = null
    d.accruedInterestComputed = null
    d.daysToNextCouponComputed = null
    d.nextCouponDateComputed = null
  } else if (canComputeCoupon) {
    // Fixed-periodic coupon bond: full cashflow-schedule YTM plus current
    // yield, accrued interest, and next-coupon tracking.
    const settlement = new Date(d.settlementDate as string | Date)
    const maturity = new Date(d.maturityDate as string | Date)
    const firstCoupon = d.firstCouponDate
      ? new Date(d.firstCouponDate as string | Date)
      : undefined

    try {
      d.ytmComputed = Number(
        calculateYTM({
          faceValue: d.faceValue!,
          pricePerBond: d.pricePerBond!,
          couponRate: d.couponRate!,
          couponFrequency: (d.payoutFrequency ?? 'annual') as CouponFrequency,
          settlementDate: settlement,
          maturityDate: maturity,
          firstCouponDate: firstCoupon,
        }).toFixed(4),
      )
    } catch (err) {
      logger.error(
        { err, isin: d.isin },
        'YTM computation failed; leaving ytmComputed null.',
      )
      d.ytmComputed = null
    }

    try {
      const cy = calculateCurrentYield({
        couponRate: d.couponRate!,
        faceValue: d.faceValue!,
        pricePerBond: d.pricePerBond!,
      })
      d.currentYieldComputed = cy === null ? null : Number(cy.toFixed(4))
    } catch (err) {
      logger.error({ err, isin: d.isin }, 'Current yield computation failed.')
      d.currentYieldComputed = null
    }

    try {
      const monthsPerPeriod = FREQUENCY_MONTHS[d.payoutFrequency!]
      const lastCoupon = firstCoupon
        ? addCalendarMonths(firstCoupon, -monthsPerPeriod)
        : new Date(d.issueDate as string | Date)
      const acc = calculateAccruedInterest({
        faceValue: d.faceValue!,
        couponRate: d.couponRate!,
        couponFrequency: d.payoutFrequency!,
        lastCouponDate: lastCoupon,
        settlementDate: settlement,
      })
      d.accruedInterestComputed = acc === null ? null : Number(acc.toFixed(4))
    } catch (err) {
      logger.error({ err, isin: d.isin }, 'Accrued interest computation failed.')
      d.accruedInterestComputed = null
    }

    try {
      if (firstCoupon) {
        const next = daysToNextCoupon({
          couponFrequency: d.payoutFrequency!,
          firstCouponDate: firstCoupon,
          settlementDate: settlement,
          maturityDate: maturity,
        })
        d.daysToNextCouponComputed = next.daysToNext
        d.nextCouponDateComputed = next.nextCouponDate.toISOString()
      }
    } catch (err) {
      logger.error({ err, isin: d.isin }, 'Next-coupon computation failed.')
    }
  }

  // Auto-generate SEO when fields are empty.
  if (
    (!d.metaTitle || !d.metaDescription) &&
    resolvedIssuerName &&
    typeof d.couponRate === 'number' &&
    typeof d.isin === 'string'
  ) {
    if (!d.metaTitle) {
      const base = `${resolvedIssuerName} Bond ${d.couponRate}% (${d.isin})`
      const full = `${base} – Yield, Rating & Maturity Details`
      d.metaTitle = full.length <= 60 ? full : truncateAtWord(base, 60)
    }
    if (!d.metaDescription) {
      const freq = humanizePayoutFrequency(d.payoutFrequency)
      const agency = d.ratingAgency ? d.ratingAgency.toUpperCase() : ''
      const rating = d.creditRating ?? ''
      const ratingPart =
        agency && rating
          ? `${agency} ${rating} rating, `
          : agency
            ? `${agency} rating, `
            : rating
              ? `${rating} rating, `
              : ''
      const couponPart =
        typeof d.couponRate === 'number' ? `${d.couponRate}% coupon, ` : ''
      const freqPart = freq ? `${freq} interest payouts, ` : ''
      const full = `Explore ${resolvedIssuerName} Bond (ISIN: ${d.isin}) with ${couponPart}${ratingPart}${freqPart}yield information, maturity date, risks, and investment details.`
      if (full.length <= 160) {
        d.metaDescription = full
      } else {
        const trimmed = `Explore ${resolvedIssuerName} Bond (ISIN: ${d.isin}) with ${couponPart}${ratingPart}${freqPart}yield, maturity, and risks.`
        d.metaDescription = trimmed.length <= 160 ? trimmed : truncateAtWord(trimmed, 160)
      }
    }
  }

  return d
}

const logSaved: CollectionAfterChangeHook = ({ doc, operation }) => {
  const d = doc as { isin?: string; displayName?: string; id?: string | number }
  logger.info(
    { isin: d.isin, displayName: d.displayName, id: d.id, operation },
    'Bond saved.',
  )
  return doc
}

const logDeleted: CollectionAfterDeleteHook = ({ doc }) => {
  const d = doc as { isin?: string; displayName?: string; id?: string | number }
  logger.info(
    { isin: d.isin, displayName: d.displayName, id: d.id },
    'Bond deleted.',
  )
}

const bondCategoryOptions = [
  { label: 'Regular', value: 'regular' },
  { label: 'Tax-Free', value: 'tax_free' },
  { label: 'Perpetual', value: 'perpetual' },
  { label: 'Subordinate Tier 2', value: 'subordinate_tier_2' },
  { label: 'AT1', value: 'at1' },
  { label: '54EC Capital Gains', value: 'capital_gains_54ec' },
  { label: 'SGB (Sovereign Gold Bond)', value: 'sgb' },
  { label: 'SDL (State Development Loan)', value: 'sdl' },
  { label: 'G-Sec', value: 'g_sec' },
  { label: 'State-Guaranteed', value: 'state_guaranteed' },
]

const payoutStructureOptions = [
  { label: 'Zero Coupon', value: 'zero_coupon' },
  { label: 'Fixed Periodic', value: 'fixed_periodic' },
  { label: 'Variable Periodic', value: 'variable_periodic' },
  { label: 'Cumulative (Paid at Maturity)', value: 'cumulative' },
]

const payoutFrequencyOptions = [
  { label: 'Monthly', value: 'monthly' },
  { label: 'Quarterly', value: 'quarterly' },
  { label: 'Semi-Annual', value: 'semi_annual' },
  { label: 'Annual', value: 'annual' },
]

// How interest grows internally on a cumulative bond (distinct from payout
// frequency, which for cumulative is always "at maturity"). OPTIONAL and
// purely informational — NOT an input to the YTM (which comes from price vs.
// the stated redemption value). Indian issuers (REC, NABARD, L&T, Tata
// Capital, Edel, etc.) usually publish only Coupon -> Redemption Value and
// never state the compounding basis, so leaving this blank (NULL) is the
// normal case and means "issuer does not specify". There is deliberately no
// "N/A" option: compounding DOES apply to a cumulative bond, it's just
// unpublished — asserting "not applicable" would be false.
const compoundingFrequencyOptions = [
  { label: 'Annual', value: 'annual' },
  { label: 'Semi-Annual', value: 'semi_annual' },
  { label: 'Quarterly', value: 'quarterly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Daily', value: 'daily' },
]

const ratingAgencyOptions = [
  { label: 'CRISIL', value: 'crisil' },
  { label: 'ICRA', value: 'icra' },
  { label: 'CARE', value: 'care' },
  { label: 'India Ratings', value: 'india_ratings' },
  { label: 'Brickwork', value: 'brickwork' },
  { label: 'Acuité', value: 'acuite' },
  { label: 'Infomerics', value: 'infomerics' },
]

type SiblingPayout = { payoutStructure?: string }
type SiblingSecurity = { securityType?: string }
type SiblingOptionGroup = { enabled?: boolean }

const couponSection: Field[] = [
  {
    type: 'collapsible',
    label: 'Coupon details',
    fields: [
      {
        name: 'payoutStructure',
        type: 'select',
        required: true,
        options: payoutStructureOptions,
      },
      {
        name: 'payoutFrequency',
        type: 'select',
        options: payoutFrequencyOptions,
        admin: {
          description:
            'How often interest is actually PAID OUT to the investor. Periodic bonds only. Zero-coupon and cumulative bonds pay everything at maturity, so this is hidden for them (their card shows "At Maturity").',
          condition: (_data, siblingData) => {
            const s = (siblingData as SiblingPayout)?.payoutStructure
            return s === 'fixed_periodic' || s === 'variable_periodic'
          },
        },
        validate: (
          value: unknown,
          { siblingData }: { siblingData: SiblingPayout },
        ) => {
          const s = siblingData?.payoutStructure
          if ((s === 'fixed_periodic' || s === 'variable_periodic') && !value) {
            return 'Payout frequency is required for periodic bonds.'
          }
          return true
        },
      },
      {
        name: 'couponRate',
        type: 'number',
        admin: {
          description:
            'Contractual annual interest rate as a percentage, e.g. 9.25 for 9.25% p.a. For a Cumulative bond this is the stated rate that accrues to maturity (shown for reference — it is NOT used to compute YTM). Never enter YTM here.',
          condition: (_data, siblingData) => {
            const s = (siblingData as SiblingPayout)?.payoutStructure
            return s === 'fixed_periodic' || s === 'cumulative'
          },
        },
        validate: (
          value: unknown,
          { siblingData }: { siblingData: SiblingPayout },
        ) => {
          const s = siblingData?.payoutStructure
          if (
            (s === 'fixed_periodic' || s === 'cumulative') &&
            (value === undefined || value === null || value === '')
          ) {
            return 'Coupon rate is required for fixed-periodic and cumulative bonds.'
          }
          return true
        },
      },
      {
        name: 'compoundingFrequency',
        type: 'select',
        options: compoundingFrequencyOptions,
        admin: {
          description:
            'Cumulative bonds only, OPTIONAL. How interest compounds internally between issue and maturity. Leave BLANK if the offer document does not state it (the usual case for Indian cumulative NCDs) — blank means "not specified", not "not applicable". Informational only; does NOT affect the YTM, which is derived from price vs. redemption value.',
          condition: (_data, siblingData) =>
            (siblingData as SiblingPayout)?.payoutStructure === 'cumulative',
        },
      },
      {
        name: 'couponBasis',
        type: 'select',
        options: [
          { label: 'Fixed', value: 'fixed' },
          { label: 'Floating', value: 'floating' },
        ],
        admin: {
          description:
            'Whether the coupon rate is fixed or floating. Not applicable to zero-coupon bonds.',
          condition: (_data, siblingData) =>
            (siblingData as SiblingPayout)?.payoutStructure !== 'zero_coupon',
        },
        validate: (
          value: unknown,
          { siblingData }: { siblingData: SiblingPayout },
        ) => {
          const s = siblingData?.payoutStructure
          // Required for the periodic structures; optional for cumulative.
          if ((s === 'fixed_periodic' || s === 'variable_periodic') && !value) {
            return 'Coupon basis is required for periodic payout structures.'
          }
          return true
        },
      },
    ],
  },
  {
    type: 'collapsible',
    label: 'Variable / floating coupon',
    admin: {
      initCollapsed: true,
      description:
        'Only used when payout structure is Variable Periodic. Hidden otherwise.',
    },
    fields: [
      {
        name: 'couponFormula',
        type: 'richText',
        admin: {
          description:
            "For variable coupon: describe the formula. e.g. 'Repo rate + 250 bps, reset quarterly'.",
          condition: (_data, siblingData) =>
            (siblingData as SiblingPayout)?.payoutStructure ===
            'variable_periodic',
        },
      },
      {
        name: 'couponBenchmark',
        type: 'select',
        options: [
          { label: 'Repo Rate', value: 'repo' },
          { label: 'Reverse Repo', value: 'reverse_repo' },
          { label: 'MIBOR', value: 'mibor' },
          { label: '91-day T-Bill', value: 't_bill_91d' },
          { label: '182-day T-Bill', value: 't_bill_182d' },
          { label: '364-day T-Bill', value: 't_bill_364d' },
          { label: '10-Year G-Sec', value: 'g_sec_10y' },
          { label: 'Custom', value: 'custom' },
        ],
        admin: {
          condition: (_data, siblingData) =>
            (siblingData as SiblingPayout)?.payoutStructure ===
            'variable_periodic',
        },
      },
      {
        name: 'couponSpreadBps',
        type: 'number',
        label: 'Coupon Spread (bps)',
        admin: {
          description: 'Spread over benchmark in basis points.',
          condition: (_data, siblingData) =>
            (siblingData as SiblingPayout)?.payoutStructure ===
            'variable_periodic',
        },
      },
      {
        name: 'couponResetFrequency',
        type: 'select',
        options: payoutFrequencyOptions,
        admin: {
          condition: (_data, siblingData) =>
            (siblingData as SiblingPayout)?.payoutStructure ===
            'variable_periodic',
        },
      },
    ],
  },
  {
    type: 'collapsible',
    label: 'Step-up schedule',
    admin: {
      initCollapsed: true,
      description: 'Optional. Only fill if the bond has a step-up coupon plan.',
    },
    fields: [
      {
        name: 'stepUpSchedule',
        type: 'array',
        labels: { singular: 'Step-up row', plural: 'Step-up schedule' },
        admin: { description: 'Step-up coupon schedule if applicable.' },
        fields: [
          { name: 'fromDate', type: 'date', required: true },
          { name: 'toDate', type: 'date', required: true },
          { name: 'rate', type: 'number', required: true },
        ],
      },
    ],
  },
]

const basicsSection: Field[] = [
  {
    name: 'issuer',
    type: 'relationship',
    relationTo: 'issuers',
    hasMany: false,
    required: true,
    filterOptions: { isActive: { equals: true } },
    admin: {
      description:
        "Pick from the Issuers master. If the issuer doesn't exist, create it in the Issuers collection first.",
    },
  },
  {
    name: 'bondCategory',
    type: 'select',
    required: true,
    options: bondCategoryOptions,
    admin: { description: 'Determines which legal disclaimers apply.' },
  },
  {
    name: 'listing',
    type: 'select',
    required: true,
    options: [
      { label: 'NSE', value: 'nse' },
      { label: 'BSE', value: 'bse' },
      { label: 'Both NSE and BSE', value: 'both' },
    ],
    admin: {
      description:
        'All bonds listed on the platform must be listed on NSE, BSE, or both. Unlisted bonds are not permitted.',
    },
  },
  {
    name: 'securityType',
    type: 'select',
    required: true,
    options: [
      { label: 'Secured', value: 'secured' },
      { label: 'Unsecured', value: 'unsecured' },
    ],
  },
  {
    name: 'assetCoverRatio',
    type: 'number',
    admin: {
      description:
        'For secured bonds. Numeric, e.g. 1.10 for 1.10x cover. Leave blank if unsecured or not applicable.',
      condition: (_data, siblingData) =>
        (siblingData as SiblingSecurity)?.securityType === 'secured',
    },
  },
]

const pricingSection: Field[] = [
  {
    name: 'faceValue',
    type: 'number',
    required: true,
    admin: {
      description: 'Per-bond face value in INR, typically 1000 or 10000.',
    },
  },
  {
    name: 'pricePerBond',
    type: 'number',
    required: true,
    admin: {
      description:
        'Indicative price per bond in INR. Frontend must render this with an "indicative" marker.',
    },
  },
  {
    name: 'maturityValue',
    label: 'Redemption / Maturity Value',
    type: 'number',
    admin: {
      description:
        'Zero-coupon and cumulative bonds only. The total amount actually paid to the investor at maturity (principal + all accumulated interest) — NOT the face value. YTM for these bonds is computed from price vs. this number and is independent of the coupon rate; leaving it blank (or reusing face value) produces a wrong, sometimes negative, yield.',
      condition: (data) => {
        const s = (data as { payoutStructure?: string })?.payoutStructure
        return s === 'zero_coupon' || s === 'cumulative'
      },
    },
    validate: (
      value: unknown,
      { data }: { data: { payoutStructure?: string } },
    ) => {
      const s = data?.payoutStructure
      if (s === 'zero_coupon' || s === 'cumulative') {
        if (value === undefined || value === null || value === '') {
          return 'Redemption / maturity value is required for zero-coupon and cumulative bonds — YTM cannot be computed without it.'
        }
        if (typeof value === 'number' && value <= 0) {
          return 'Redemption / maturity value must be positive.'
        }
      }
      return true
    },
  },
  {
    name: 'minOrderQty',
    type: 'number',
    required: true,
    defaultValue: 1,
  },
  {
    name: 'minOrderValue',
    type: 'number',
    admin: {
      description:
        'Auto-calculated as pricePerBond × minOrderQty if left empty. You can override.',
    },
  },
  {
    name: 'totalQtyAvailable',
    type: 'number',
    admin: {
      description:
        "Total units available across all investors. Used to drive 'low stock' badge.",
    },
  },
  {
    name: 'lowStockThreshold',
    type: 'number',
    defaultValue: 10,
    admin: {
      description:
        "When totalQtyAvailable falls below this, the 'Closing Soon' badge auto-applies on the frontend.",
    },
  },
  {
    name: 'settlementDate',
    type: 'date',
    admin: {
      description:
        'Defaults to T+2 from today. Used for YTM and accrued interest calculation.',
    },
  },
  {
    name: 'firstCouponDate',
    type: 'date',
    admin: {
      description:
        'Date of the first coupon payout. Used to determine the day-of-month for periodic payouts and the YTM cashflow schedule.',
      condition: (_data, siblingData) =>
        (siblingData as SiblingPayout)?.payoutStructure !== 'zero_coupon',
    },
  },
  {
    name: 'liveYieldPreview',
    type: 'ui',
    admin: {
      components: {
        Field: '/components/admin/BondYieldPreview#BondYieldPreview',
      },
    },
  },
  {
    name: 'ytmComputed',
    label: 'YTM (computed)',
    type: 'number',
    admin: {
      readOnly: true,
      description:
        'Auto-calculated YTM (%). Recomputed on every save. Indicative value based on the price as-of date.',
    },
  },
  {
    name: 'currentYieldComputed',
    label: 'Current Yield (computed)',
    type: 'number',
    admin: {
      readOnly: true,
      description:
        'Auto-calculated current yield (%). = (coupon × faceValue) / pricePerBond. Indicative.',
    },
  },
  {
    name: 'accruedInterestComputed',
    label: 'Accrued Interest (computed)',
    type: 'number',
    admin: {
      readOnly: true,
      description:
        'Auto-calculated accrued interest per bond in INR. Indicative; varies with settlement date.',
    },
  },
  {
    name: 'daysToNextCouponComputed',
    type: 'number',
    admin: { readOnly: true },
  },
  {
    name: 'nextCouponDateComputed',
    type: 'date',
    admin: { readOnly: true },
  },
  {
    name: 'priceAsOf',
    type: 'date',
    admin: {
      description:
        'Date these prices/yields are indicative of. Defaults to today on save.',
    },
  },
  {
    name: 'isHighYield',
    type: 'checkbox',
    defaultValue: false,
    admin: { description: "Manual toggle for 'High Yield' badge. Use sparingly." },
  },
]

const datesSection: Field[] = [
  { name: 'issueDate', type: 'date', required: true },
  { name: 'allotmentDate', type: 'date' },
  {
    name: 'maturityDate',
    type: 'date',
    required: true,
    validate: validateFutureDate,
    admin: { description: 'Must be in the future.' },
  },
  { name: 'nextCouponDate', type: 'date' },
  {
    name: 'tenureRemainingDays',
    type: 'number',
    admin: {
      readOnly: true,
      description: 'Auto-calculated from maturityDate on save.',
    },
  },
  {
    name: 'tenureBucket',
    type: 'select',
    options: [
      { label: 'Ultra Short (<90 days)', value: 'ultra_short' },
      { label: 'Short (90-1095 days)', value: 'short' },
      { label: 'Medium (1095-2555 days)', value: 'medium' },
      { label: 'Long (>2555 days)', value: 'long' },
    ],
    admin: {
      description:
        'Auto-derived from tenureRemainingDays unless overridden: <90 days = ultra_short, 90-1095 = short, 1095-2555 = medium, >2555 = long.',
    },
  },
  {
    name: 'callOption',
    type: 'group',
    fields: [
      { name: 'enabled', type: 'checkbox', defaultValue: false },
      {
        name: 'dates',
        type: 'array',
        labels: { singular: 'Call date', plural: 'Call dates' },
        admin: {
          condition: (_data, siblingData) =>
            (siblingData as SiblingOptionGroup)?.enabled === true,
        },
        fields: [
          { name: 'callDate', type: 'date', required: true },
          { name: 'callPrice', type: 'number' },
        ],
      },
    ],
  },
  {
    name: 'putOption',
    type: 'group',
    fields: [
      { name: 'enabled', type: 'checkbox', defaultValue: false },
      {
        name: 'dates',
        type: 'array',
        labels: { singular: 'Put date', plural: 'Put dates' },
        admin: {
          condition: (_data, siblingData) =>
            (siblingData as SiblingOptionGroup)?.enabled === true,
        },
        fields: [
          { name: 'putDate', type: 'date', required: true },
          { name: 'putPrice', type: 'number' },
        ],
      },
    ],
  },
]

const creditSection: Field[] = [
  {
    name: 'creditRating',
    type: 'text',
    required: true,
    admin: {
      description: "e.g. 'AA / Stable', 'AAA', 'BBB+ / Negative'.",
    },
  },
  {
    name: 'ratingAgency',
    type: 'select',
    required: true,
    options: ratingAgencyOptions,
  },
  {
    name: 'ratingOutlook',
    type: 'select',
    options: [
      { label: 'Stable', value: 'stable' },
      { label: 'Positive', value: 'positive' },
      { label: 'Negative', value: 'negative' },
      { label: 'Rating Watch', value: 'rating_watch' },
    ],
  },
  { name: 'ratingDate', type: 'date' },
  {
    name: 'ratingReport',
    type: 'upload',
    relationTo: 'media',
    admin: { description: 'Upload the latest rating rationale PDF.' },
  },
]

const contentSection: Field[] = [
  {
    name: 'shortPitch',
    type: 'text',
    validate: validateMaxLen(200),
    admin: {
      description:
        "One-line tagline for cards. e.g. 'AAA-rated NBFC with 90-year track record.' Hard cap at 200 chars.",
    },
  },
  {
    name: 'whyInvest',
    type: 'array',
    maxRows: 6,
    labels: { singular: 'Reason', plural: 'Why invest' },
    fields: [
      { name: 'text', type: 'text', required: true },
      {
        name: 'icon',
        type: 'text',
        admin: { description: 'Lucide icon name.' },
      },
    ],
  },
  {
    name: 'risks',
    type: 'array',
    maxRows: 8,
    labels: { singular: 'Risk factor', plural: 'Risk factors' },
    admin: {
      description: 'Optional. List any risk factors worth calling out for this bond.',
    },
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
  {
    name: 'issuerOverviewOverride',
    type: 'richText',
    admin: {
      description:
        "Optional override for the 'About the Issuer' section on this bond's page. If empty, the issuer's default overview is used.",
    },
  },
  {
    name: 'financialHighlightsOverride',
    type: 'array',
    maxRows: 8,
    labels: { singular: 'Highlight', plural: 'Financial highlights override' },
    admin: {
      description:
        "Optional override. If empty, the issuer's default financial highlights are used.",
    },
    fields: [
      { name: 'label', type: 'text', required: true },
      { name: 'value', type: 'text', required: true },
      { name: 'asOf', type: 'date' },
    ],
  },
  { name: 'description', type: 'richText' },
  {
    name: 'bondFAQs',
    type: 'array',
    maxRows: 12,
    labels: { singular: 'FAQ', plural: 'Bond FAQs' },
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
      {
        name: 'label',
        type: 'text',
        required: true,
        admin: {
          description:
            "e.g. 'Information Memorandum', 'Rating Report', 'Trust Deed'.",
        },
      },
      { name: 'sortOrder', type: 'number', defaultValue: 100 },
    ],
  },
]

const displaySection: Field[] = [
  {
    name: 'tags',
    type: 'relationship',
    relationTo: 'tags',
    hasMany: true,
    filterOptions: { appliesTo: { in: ['bonds', 'all'] } },
  },
  {
    name: 'badges',
    type: 'relationship',
    relationTo: 'badges',
    hasMany: true,
    filterOptions: { appliesTo: { in: ['bonds', 'all'] } },
  },
  { name: 'featuredOnHomepage', type: 'checkbox', defaultValue: false },
  {
    name: 'cardImage',
    type: 'upload',
    relationTo: 'media',
    admin: {
      description:
        'Optional override for the card thumbnail. If empty, issuer logo is used.',
    },
  },
  {
    name: 'bannerImage',
    type: 'upload',
    relationTo: 'media',
    admin: {
      description: 'Hero banner on the bond detail page. 1600x600 recommended.',
    },
  },
  {
    name: 'cardSubtitleOverride',
    type: 'text',
    admin: {
      description:
        'Optional override for the card subtitle. Defaults to issuer name.',
    },
  },
  {
    name: 'listingPriority',
    type: 'number',
    defaultValue: 100,
    admin: {
      description:
        'Lower numbers appear first within the same tag section. Use 10/20/30 for hand-picked priority.',
    },
  },
]

const seoSection: Field[] = [
  {
    name: 'metaTitle',
    type: 'text',
    validate: validateMaxLen(60),
    admin: { description: 'Hard cap at 60 chars.' },
  },
  {
    name: 'metaDescription',
    type: 'textarea',
    validate: validateMaxLen(160),
    admin: { description: 'Hard cap at 160 chars.' },
  },
  { name: 'ogImage', type: 'upload', relationTo: 'media' },
  {
    name: 'noIndex',
    type: 'checkbox',
    defaultValue: false,
    admin: { description: 'Tick to exclude this bond from search engines.' },
  },
]

export const Bonds: CollectionConfig = {
  slug: 'bonds',
  labels: { singular: 'Bond', plural: 'Bonds' },
  access: {
    read: readPublic,
    create: canEditProducts,
    update: canEditProducts,
    delete: superAdminOnly,
  },
  admin: {
    useAsTitle: 'displayName',
    defaultColumns: [
      'displayName',
      'isin',
      'issuerNameCached',
      'creditRating',
      'ytm',
      'maturityDate',
      'status',
    ],
    listSearchableFields: ['displayName', 'isin', 'issuerNameCached'],
    group: 'Catalog',
    hidden: hiddenUnlessProducts,
    description:
      'Listed bonds catalog. All bonds must be listed on NSE, BSE, or both — unlisted bonds are not permitted on the platform.',
  },
  hooks: {
    beforeValidate: [computeAutoFieldsAndValidate],
    afterChange: [logSaved, audit.afterChange],
    afterDelete: [logDeleted, audit.afterDelete],
  },
  fields: [
    {
      name: 'isin',
      label: 'ISIN',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: validateIsin,
      admin: {
        description:
          '12-character ISIN. Format: 2 letters + 10 alphanumeric, last char must be a digit. Example: INE414G07AZ3.',
      },
    },
    {
      name: 'displayName',
      type: 'text',
      required: true,
      admin: {
        description: "Card title, e.g. 'Muthoot Finance Ltd NCD Series VIII'.",
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description:
          'Auto-generated from displayName on save; lowercase, hyphenated. You can override.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Coming Soon', value: 'coming_soon' },
        { label: 'Sold Out', value: 'sold_out' },
        { label: 'Closed', value: 'closed' },
      ],
    },
    {
      name: 'issuerNameCached',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description:
          'Auto-synced from related issuer. Used for list search and frontend rendering. Do not edit manually.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        { label: 'Basics', fields: basicsSection },
        { label: 'Coupon & Payout', fields: couponSection },
        {
          label: 'Pricing & Yield',
          description:
            'All price and yield fields are indicative. Frontend must render them with an explicit "indicative" marker.',
          fields: pricingSection,
        },
        { label: 'Dates', fields: datesSection },
        { label: 'Credit', fields: creditSection },
        { label: 'Content', fields: contentSection },
        { label: 'Display', fields: displaySection },
        { label: 'SEO', fields: seoSection },
      ],
    },
  ],
}

export default Bonds
