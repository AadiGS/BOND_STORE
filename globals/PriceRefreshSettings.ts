import type { GlobalConfig } from 'payload'

import { canEditProducts } from '../access'
import { reschedulePriceRefresh } from '../lib/price-refresh-scheduler'

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * Admin-configurable schedule for the daily bond price refresh. An in-app
 * scheduler (lib/price-refresh-scheduler) reads this global and fires the run
 * at the configured IST time; changing it here reschedules immediately — no
 * SSH, no redeploy. The "Run Now" button triggers a run on demand.
 */
export const PriceRefreshSettings: GlobalConfig = {
  slug: 'price-refresh-settings',
  label: 'Price Refresh',
  access: {
    read: canEditProducts,
    update: canEditProducts,
  },
  admin: {
    group: 'Catalog',
    description:
      'Automated daily bond price refresh. Prices are derived from each bond’s Target YTM and published for the next trading day.',
  },
  hooks: {
    afterChange: [
      ({ doc, previousDoc, req }) => {
        const d = doc as Record<string, unknown>
        const p = (previousDoc ?? {}) as Record<string, unknown>
        // Only reschedule when a schedule-relevant field changes (not on the
        // lastRunAt/lastResult stamps the runner writes).
        const scheduleChanged =
          d.enabled !== p.enabled ||
          d.runTimeIst !== p.runTimeIst ||
          d.days !== p.days
        if (scheduleChanged) {
          void reschedulePriceRefresh(req.payload)
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'When off, the scheduled daily run is paused. "Run Now" still works.',
      },
    },
    {
      name: 'runTimeIst',
      label: 'Run time (IST, 24h)',
      type: 'text',
      defaultValue: '15:30',
      admin: {
        description:
          'When the daily run fires, in IST (Asia/Kolkata), 24-hour HH:MM. Default 15:30 — just after Indian market close.',
      },
      validate: (value: unknown) => {
        if (typeof value !== 'string' || !TIME_RE.test(value)) {
          return 'Enter a 24-hour time as HH:MM, e.g. 15:30.'
        }
        return true
      },
    },
    {
      name: 'days',
      type: 'select',
      defaultValue: 'weekdays',
      options: [
        { label: 'Weekdays (Mon–Fri)', value: 'weekdays' },
        { label: 'Every day', value: 'daily' },
      ],
      admin: {
        description:
          'Trading holidays are not excluded — a run on a non-trading day simply recomputes the same indicative prices.',
      },
    },
    {
      name: 'runNow',
      type: 'ui',
      admin: {
        components: {
          Field: '/components/admin/PriceRefreshRunNow#PriceRefreshRunNow',
        },
      },
    },
    {
      name: 'lastRunAt',
      type: 'date',
      admin: {
        readOnly: true,
        description: 'When the price refresh last ran (any trigger).',
      },
    },
    {
      name: 'lastResult',
      type: 'text',
      admin: {
        readOnly: true,
        description: 'Summary of the most recent run.',
      },
    },
  ],
}

export default PriceRefreshSettings
