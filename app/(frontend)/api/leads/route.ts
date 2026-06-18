import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

import { CONSENT_VERSION } from '@/lib/consent-version'
import {
  isValidEmail,
  isValidPincode,
  normalizeIndianPhone,
} from '@/lib/lead-normalize'
import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'

const PRODUCT_TYPE = z.enum([
  'bond',
  'mutual_fund',
  'other_product',
  'general',
])

const Schema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().refine(isValidEmail, 'Invalid email'),
  phone: z.string().refine(
    (p) => normalizeIndianPhone(p) !== null,
    'Invalid Indian mobile',
  ),
  city: z.string().min(1).max(80),
  pinCode: z
    .string()
    .optional()
    .refine((p) => !p || isValidPincode(p), 'Pincode must be 6 digits'),
  investmentAmountRange: z.enum([
    'under_1l',
    '1l_5l',
    '5l_10l',
    '10l_25l',
    '25l_1cr',
    'above_1cr',
  ]),
  investmentHorizon: z
    .enum([
      'under_1y',
      '1_3y',
      '3_5y',
      '5_10y',
      'above_10y',
      'not_sure',
    ])
    .optional(),
  message: z.string().max(1000).optional(),
  sourceProductType: PRODUCT_TYPE,
  sourceProductSlug: z.string().optional(),
  sourcePageUrl: z.string().url().optional(),
  referrerUrl: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  utmTerm: z.string().optional(),
  utmContent: z.string().optional(),
  consentContactGiven: z.literal(true),
  consentMarketingGiven: z.boolean().optional(),
  consentWhatsappGiven: z.boolean().optional(),
  ageConfirmed: z.literal(true),
  turnstileToken: z.string().optional(),
})

/* ─── simple in-memory rate limit: max 3 per IP per 10 min ─── */
const WINDOW_MS = 10 * 60 * 1000
const MAX_HITS = 3
const ipHits: Map<string, number[]> = new Map()

const rateLimit = (ip: string): { ok: boolean; retryAfterSec?: number } => {
  const now = Date.now()
  const hits = (ipHits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (hits.length >= MAX_HITS) {
    const oldest = hits[0]!
    return { ok: false, retryAfterSec: Math.ceil((WINDOW_MS - (now - oldest)) / 1000) }
  }
  hits.push(now)
  ipHits.set(ip, hits)
  return { ok: true }
}

async function verifyTurnstile(token?: string, ip?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true // dev mode without keys
  if (!token) return false
  try {
    const body = new URLSearchParams()
    body.set('secret', secret)
    body.set('response', token)
    if (ip) body.set('remoteip', ip)
    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body,
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
      },
    )
    const json = (await res.json()) as { success?: boolean }
    return json.success === true
  } catch (err) {
    logger.warn({ err }, 'Turnstile verify call failed.')
    return false
  }
}

const extractIp = (req: NextRequest): string => {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0]!.trim()
  return req.headers.get('x-real-ip') ?? ''
}

async function buildSnapshot(
  payload: Awaited<ReturnType<typeof getPayloadClient>>,
  productType: string,
  slug?: string,
): Promise<{ snapshot: Record<string, unknown>; refs: Record<string, unknown> }> {
  if (!slug || productType === 'general') return { snapshot: {}, refs: {} }
  try {
    if (productType === 'bond') {
      const res = await payload.find({
        collection: 'bonds',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 1,
      })
      const b = res.docs[0] as unknown as Record<string, unknown> | undefined
      if (!b) return { snapshot: {}, refs: {} }
      return {
        snapshot: {
          displayName: b.displayName,
          isin: b.isin,
          listing: b.listing,
          creditRating: b.creditRating,
          pricePerBond: b.pricePerBond,
          ytmComputed: b.ytmComputed,
          couponRate: b.couponRate,
          maturityDate: b.maturityDate,
        },
        refs: { sourceBond: b.id },
      }
    }
    if (productType === 'mutual_fund') {
      const res = await payload.find({
        collection: 'mutual-funds',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 1,
      })
      const m = res.docs[0] as unknown as Record<string, unknown> | undefined
      if (!m) return { snapshot: {}, refs: {} }
      return {
        snapshot: {
          displayName: m.schemeName,
          schemeCode: m.schemeCode,
          category: m.category,
          nav: m.nav,
          returns1Y: m.returns1Y,
          returns3Y: m.returns3Y,
          aum: m.aum,
        },
        refs: { sourceMF: m.id },
      }
    }
    if (productType === 'other_product') {
      const res = await payload.find({
        collection: 'other-products',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 1,
      })
      const o = res.docs[0] as unknown as Record<string, unknown> | undefined
      if (!o) return { snapshot: {}, refs: {} }
      return {
        snapshot: {
          title: o.title,
          productCategory: o.productCategory,
          provider:
            (o.provider as { providerName?: string } | undefined)?.providerName,
        },
        refs: { sourceOtherProduct: o.id },
      }
    }
  } catch (err) {
    logger.warn({ err, productType, slug }, 'Snapshot build failed.')
  }
  return { snapshot: {}, refs: {} }
}

export async function POST(req: NextRequest) {
  const ip = extractIp(req)
  const limit = rateLimit(ip || 'unknown')
  if (!limit.ok) {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          {
            field: '_root',
            message: `You're submitting too often. Try again in ${limit.retryAfterSec ?? 60} seconds.`,
          },
        ],
      },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { ok: false, errors: [{ field: '_root', message: 'Invalid JSON.' }] },
      { status: 400 },
    )
  }
  const parsed = Schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        errors: parsed.error.issues.map((e) => ({
          field: e.path.join('.') || '_root',
          message: e.message,
        })),
      },
      { status: 400 },
    )
  }
  const data = parsed.data

  const captchaOk = await verifyTurnstile(data.turnstileToken, ip)
  if (!captchaOk) {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          {
            field: 'turnstileToken',
            message: 'Captcha verification failed. Please retry.',
          },
        ],
      },
      { status: 400 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const { snapshot, refs } = await buildSnapshot(
      payload,
      data.sourceProductType,
      data.sourceProductSlug,
    )

    const userAgent = req.headers.get('user-agent') ?? ''

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const created = (await (payload.create as (a: any) => Promise<{ id: string | number }>)({
      collection: 'leads',
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        city: data.city,
        pinCode: data.pinCode,
        investmentAmountRange: data.investmentAmountRange,
        investmentHorizon: data.investmentHorizon,
        message: data.message,
        sourceProductType: data.sourceProductType,
        sourceProductSlug: data.sourceProductSlug,
        sourceProductSnapshot: snapshot,
        sourcePageUrl: data.sourcePageUrl,
        referrerUrl: data.referrerUrl,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        utmTerm: data.utmTerm,
        utmContent: data.utmContent,
        userIp: ip || undefined,
        userAgent,
        consentContactGiven: data.consentContactGiven,
        consentMarketingGiven: data.consentMarketingGiven ?? false,
        consentWhatsappGiven: data.consentWhatsappGiven ?? false,
        ageConfirmed: data.ageConfirmed,
        consentVersion: CONSENT_VERSION,
        status: 'new',
        ...refs,
      },
    }))

    return NextResponse.json({ ok: true, leadId: created.id })
  } catch (err) {
    logger.error({ err }, 'Lead create failed.')
    return NextResponse.json(
      {
        ok: false,
        errors: [
          {
            field: '_root',
            message: 'Something went wrong on our end. Please try again or email us.',
          },
        ],
      },
      { status: 500 },
    )
  }
}
