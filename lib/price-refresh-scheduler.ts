/**
 * In-app scheduler for the daily bond price refresh.
 *
 * Runs inside the Node server process (started from Payload `onInit`). It reads
 * the Price Refresh global and fires `runPriceRefresh` at the configured IST
 * time. Changing the global reschedules it (the global's afterChange calls
 * `reschedulePriceRefresh`), so the admin controls the time with no redeploy.
 *
 * No cron library: IST is a fixed offset (UTC+5:30, India observes no DST), so
 * the next fire time is computed exactly with a single setTimeout that
 * re-arms itself after each run. Handles up to an 8-day gap, well within the
 * ~24-day setTimeout limit.
 *
 * Assumes a single app instance (pm2 fork / single `next start`) — one process,
 * one timer, no duplicate fires. For a multi-instance deploy, gate behind a
 * leader election or use an external trigger.
 */

import type { Payload } from 'payload'

import { nextFireTime } from './ist-schedule'
import { logger } from './logger'
import { runPriceRefresh } from './price-refresh-runner'

let timer: ReturnType<typeof setTimeout> | null = null
let running = false

type Settings = {
  enabled?: boolean
  runTimeIst?: string
  days?: string
}

const readSettings = async (payload: Payload): Promise<Settings | null> => {
  try {
    return (await payload.findGlobal({
      slug: 'price-refresh-settings',
    })) as Settings
  } catch (err) {
    logger.warn({ err }, 'price-refresh scheduler: could not read settings.')
    return null
  }
}

/**
 * (Re)arm the schedule from the current global. Clears any existing timer first,
 * so it is safe to call repeatedly (startup + on every settings change).
 */
export async function startPriceRefreshScheduler(payload: Payload): Promise<void> {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }

  const settings = await readSettings(payload)
  if (!settings || settings.enabled === false) {
    logger.info('price-refresh scheduler: disabled or unset — no run scheduled.')
    return
  }

  const runTimeIst = settings.runTimeIst ?? '15:30'
  const days = settings.days ?? 'weekdays'
  const fireAt = nextFireTime(runTimeIst, days)
  if (!fireAt) {
    logger.warn(
      { runTimeIst, days },
      'price-refresh scheduler: invalid schedule — not scheduled.',
    )
    return
  }

  const delay = Math.max(1000, fireAt.getTime() - Date.now())
  timer = setTimeout(() => {
    const fire = async () => {
      if (running) {
        logger.warn(
          'price-refresh scheduler: previous run still in progress — skipping.',
        )
      } else {
        running = true
        try {
          await runPriceRefresh(payload, 'scheduler')
        } catch (err) {
          logger.error({ err }, 'price-refresh scheduler: run failed.')
        } finally {
          running = false
        }
      }
      // Re-arm for the next occurrence.
      await startPriceRefreshScheduler(payload)
    }
    void fire()
  }, delay)
  // Don't let a pending timer keep short-lived processes (e.g. `next build`,
  // typegen) alive; the long-running server stays up via its HTTP listener.
  ;(timer as unknown as { unref?: () => void }).unref?.()

  logger.info(
    { fireAt: fireAt.toISOString(), runTimeIst, days, tz: 'Asia/Kolkata (UTC+5:30)' },
    'price-refresh scheduler: armed.',
  )
}

/** Re-arm the schedule after a settings change. */
export async function reschedulePriceRefresh(payload: Payload): Promise<void> {
  await startPriceRefreshScheduler(payload)
}
