/**
 * Shared price-refresh runner.
 *
 * The single implementation behind every trigger — the in-app scheduler, the
 * admin "Run Now" button, and the /api/cron endpoint. It prices for the NEXT
 * calendar day (valuation date = tomorrow), keeping the T+2 settlement
 * convention, so an evening run produces the prices shown when the next trading
 * day opens.
 *
 * Structure-agnostic: it never branches on payout type — `bondPriceAt` decides
 * how each bond is priced. Only PRICE-driven fields are rewritten when the price
 * moves; TIME-driven fields (accrued interest, coupon countdown) are refreshed
 * even when the rounded price is unchanged; nothing is written when nothing
 * changed. It emails the admin an informational summary and records the run on
 * the Price Refresh global.
 */

import type { Payload } from 'payload'

import { bondPriceAt, getSettlementDate } from './bond-math'
import { getEmailSettings, sendEmail } from './email'
import { logger } from './logger'
import { priceDelta, priceWriteMode, skipReason } from './price-diff'
import {
  PriceUpdateEmail,
  type PriceUpdateRow,
  type SkippedRow,
} from '../emails/PriceUpdateEmail'

export type PriceRefreshSummary = {
  ok: boolean
  forDate: string
  updated: number
  timeRefreshed: number
  unchanged: number
  skipped: number
  errors: number
  emailSent: boolean
  ms: number
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBond = Record<string, any>

const round = (n: number, dp: number) => Number(n.toFixed(dp))

const localYmd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`

/** Best-effort: stamp the run onto the Price Refresh global for admin display. */
const recordRun = async (
  payload: Payload,
  summary: PriceRefreshSummary,
  trigger: string,
): Promise<void> => {
  try {
    await payload.updateGlobal({
      slug: 'price-refresh-settings',
      data: {
        lastRunAt: new Date().toISOString(),
        lastResult: `${summary.forDate} · ${trigger} · ${summary.updated} updated, ${summary.timeRefreshed} time-refreshed, ${summary.unchanged} unchanged, ${summary.skipped} skipped, ${summary.errors} errors`,
      },
      // Only schedule fields trigger a reschedule; this write does not.
      overrideAccess: true,
    })
  } catch (err) {
    logger.warn({ err }, 'price-refresh: could not record run on global.')
  }
}

/**
 * Price every active bond for the next trading day and publish the results.
 * `trigger` is a short label ("scheduler" | "run-now" | "cron") for logs/email.
 */
export async function runPriceRefresh(
  payload: Payload,
  trigger = 'manual',
): Promise<PriceRefreshSummary> {
  // Valuation date = tomorrow; settlement = tomorrow + T+2 (today + 3).
  const settlement = getSettlementDate(3)
  const settlementIso = settlement.toISOString()
  const forDateLabel = localYmd(getSettlementDate(1))

  const start = Date.now()
  const rows: PriceUpdateRow[] = []
  const skippedRows: SkippedRow[] = []
  let updated = 0
  let timeRefreshed = 0
  let unchanged = 0
  let errors = 0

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

      if (mode === 'skip') {
        unchanged++
        continue
      }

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

  // Informational email to the admin (never blocks the run).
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

  const summary: PriceRefreshSummary = {
    ok: true,
    forDate: forDateLabel,
    updated,
    timeRefreshed,
    unchanged,
    skipped,
    errors,
    emailSent,
    ms: Date.now() - start,
  }
  logger.info({ ...summary, trigger }, 'price-refresh: run complete.')
  await recordRun(payload, summary, trigger)
  return summary
}
