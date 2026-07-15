/**
 * Daily price-refresh job.
 *
 * Intended to run once after market close — by default 15:30 IST on a trading
 * day — so the platform already shows the correct prices when the next trading
 * day opens. The execution time is NOT hardcoded here: this endpoint prices
 * whenever it is invoked; the schedule lives entirely in whatever external
 * scheduler (Vercel Cron / EventBridge / cron) POSTs it, so it can be changed
 * without touching code.
 *
 * For every ACTIVE bond it calls the shared Pricing Engine, writes the new
 * `pricePerBond` (+ the derived computed fields), and emails the admin an
 * informational summary of what changed. There is no approval step — prices go
 * live automatically; an admin can override any price by editing the bond.
 *
 * The handler is completely AGNOSTIC to payout structure: it never branches on
 * Zero Coupon / Cumulative / Fixed / Variable. `bondPriceAt` decides how each
 * bond is priced. Updating each bond triggers the bond's own afterChange hooks,
 * which revalidate the frontend.
 *
 * Auth: shared CRON_SECRET via `Authorization: Bearer <secret>` or `{ secret }`
 * in the JSON body — mirroring /api/revalidate.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getEmailSettings, sendEmail } from '@/lib/email'
import { bondPriceAt, getSettlementDate } from '@/lib/bond-math'
import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'
import { priceDelta, priceWriteMode, skipReason } from '@/lib/price-diff'
import { getClientIp, rateLimit } from '@/lib/rate-limit'
import {
  PriceUpdateEmail,
  type PriceUpdateRow,
  type SkippedRow,
} from '@/emails/PriceUpdateEmail'

const WINDOW_MS = 60 * 1000
const MAX_HITS = 5

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBond = Record<string, any>

const round = (n: number, dp: number) => Number(n.toFixed(dp))

const localYmd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const limit = rateLimit({
    bucket: 'cron-price-refresh',
    identifier: ip,
    maxHits: MAX_HITS,
    windowMs: WINDOW_MS,
  })
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'rate_limited', retryAfterSec: limit.retryAfterSec },
      { status: 429 },
    )
  }

  const secret = process.env.CRON_SECRET
  if (!secret) {
    logger.error('CRON_SECRET is not set. /api/cron/price-refresh is closed.')
    return NextResponse.json(
      { ok: false, error: 'not_configured' },
      { status: 503 },
    )
  }

  const authHeader = req.headers.get('authorization')
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  let bodySecret: string | undefined
  try {
    const body = (await req.json()) as { secret?: unknown }
    if (typeof body?.secret === 'string') bodySecret = body.secret
  } catch {
    // empty / non-JSON body is fine; fall back to the bearer token
  }
  if ((bearer ?? bodySecret) !== secret) {
    logger.warn({ ip }, 'price-refresh: bad or missing secret')
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  const payload = await getPayloadClient()
  const settlement = getSettlementDate()
  const settlementIso = settlement.toISOString()
  const forDateLabel = localYmd(settlement)

  const start = Date.now()
  const rows: PriceUpdateRow[] = []
  const skippedRows: SkippedRow[] = []
  let updated = 0
  let timeRefreshed = 0
  let unchanged = 0
  let errors = 0

  try {
    const active = await payload.find({
      collection: 'bonds',
      where: { status: { equals: 'active' } },
      limit: 1000,
      depth: 0,
    })

    for (const raw of active.docs as AnyBond[]) {
      try {
        // Same call for EVERY structure; the engine decides how to price it.
        const priced = bondPriceAt(
          {
            payoutStructure: raw.payoutStructure,
            faceValue: raw.faceValue,
            couponRate: raw.couponRate,
            couponFrequency: raw.payoutFrequency,
            firstCouponDate: raw.firstCouponDate
              ? new Date(raw.firstCouponDate)
              : null,
            maturityDate: raw.maturityDate ? new Date(raw.maturityDate) : null,
            recordDateOffsetDays: raw.recordDateOffsetDays,
            maturityValue: raw.maturityValue,
            couponRateSchedule: raw.couponRateSchedule,
            targetYtm: raw.targetYtm,
          },
          settlement,
        )

        if (priced.price === null) {
          skippedRows.push({
            displayName: (raw.displayName as string) || (raw.isin as string),
            isin: raw.isin as string,
            reason: skipReason(raw, settlement),
          })
          continue
        }

        const previousPrice =
          typeof raw.pricePerBond === 'number' ? raw.pricePerBond : null
        const newPrice = round(priced.price, 2)

        // Time-driven fields — change daily regardless of the price and must
        // stay current even when the rounded price does not move.
        const newAccrued =
          priced.accruedInterest !== null ? round(priced.accruedInterest, 2) : null
        const newDaysToNextCoupon = priced.daysToNextCoupon
        const timeFields = {
          accruedInterestComputed: newAccrued,
          nextCouponDateComputed: priced.nextCouponDate
            ? priced.nextCouponDate.toISOString()
            : null,
          daysToNextCouponComputed: newDaysToNextCoupon,
        }

        const mode = priceWriteMode({
          previousPrice,
          newPrice,
          storedAccrued:
            typeof raw.accruedInterestComputed === 'number'
              ? raw.accruedInterestComputed
              : null,
          newAccrued,
          storedDaysToNextCoupon:
            typeof raw.daysToNextCouponComputed === 'number'
              ? raw.daysToNextCouponComputed
              : null,
          newDaysToNextCoupon:
            typeof newDaysToNextCoupon === 'number' ? newDaysToNextCoupon : null,
        })

        // Nothing changed (e.g. a same-day re-run, or a zero-coupon bond whose
        // price rounds the same) — no write, no revalidation.
        if (mode === 'skip') {
          unchanged++
          continue
        }

        // Price unchanged but a time-driven field moved — refresh ONLY the
        // time-driven subset, leaving the price-driven fields untouched.
        if (mode === 'time-only') {
          await payload.update({
            collection: 'bonds',
            id: raw.id,
            overrideAccess: true,
            data: timeFields,
          })
          timeRefreshed++
          continue
        }

        // Price moved — publish the new price plus every derived field.
        await payload.update({
          collection: 'bonds',
          id: raw.id,
          overrideAccess: true,
          data: {
            pricePerBond: newPrice,
            priceAsOf: settlementIso,
            currentYieldComputed:
              priced.currentYield !== null ? round(priced.currentYield, 4) : null,
            ...timeFields,
          },
        })

        const { absDiff, pctDiff } = priceDelta(previousPrice, newPrice)
        rows.push({
          displayName: (raw.displayName as string) || (raw.isin as string),
          isin: raw.isin as string,
          previousPrice,
          newPrice,
          absDiff,
          pctDiff,
          targetYtm: typeof raw.targetYtm === 'number' ? raw.targetYtm : null,
        })
        updated++
      } catch (err) {
        errors++
        logger.error(
          { err, bond: raw.id, isin: raw.isin },
          'price-refresh: failed to update bond price.',
        )
      }
    }

    const skipped = skippedRows.length

    // Informational email to the admin (never blocks the job).
    let emailSent = false
    if (updated + timeRefreshed + unchanged + skipped > 0) {
      try {
        const settings = await getEmailSettings()
        const to = settings?.ownerNotificationEmail
        if (to) {
          const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? ''
          const res = await sendEmail({
            to,
            subject: `Daily bond price update — ${rows.length} price change${
              rows.length === 1 ? '' : 's'
            }, ${skipped} skipped (${forDateLabel})`,
            kind: 'notification',
            tag: 'price-refresh',
            react: PriceUpdateEmail({
              rows,
              skippedRows,
              timeRefreshedCount: timeRefreshed,
              unchangedCount: unchanged,
              forDate: forDateLabel,
              siteUrl,
            }),
          })
          emailSent = res.ok
        } else {
          logger.warn(
            'price-refresh: EmailSettings.ownerNotificationEmail is empty — summary email skipped.',
          )
        }
      } catch (err) {
        logger.error({ err }, 'price-refresh: summary email failed.')
      }
    }

    const ms = Date.now() - start
    logger.info(
      {
        updated,
        timeRefreshed,
        unchanged,
        skipped,
        errors,
        emailSent,
        forDate: forDateLabel,
        ms,
      },
      'price-refresh: run complete.',
    )
    return NextResponse.json({
      ok: true,
      forDate: forDateLabel,
      updated,
      timeRefreshed,
      unchanged,
      skipped,
      errors,
      emailSent,
      ms,
    })
  } catch (err) {
    logger.error({ err }, 'price-refresh: run failed.')
    return NextResponse.json({ ok: false, error: 'run_failed' }, { status: 500 })
  }
}
