import { describe, expect, it } from 'vitest'

import { nextFireTime } from './ist-schedule'

// IST 15:30 == 10:00 UTC (UTC+5:30, no DST).
describe('nextFireTime', () => {
  it('fires the same IST day when now is before the cutoff (weekday)', () => {
    // Mon 2026-07-13 14:30 IST (09:00 UTC)
    const now = new Date('2026-07-13T09:00:00Z')
    const f = nextFireTime('15:30', 'weekdays', now)!
    expect(f.toISOString()).toBe('2026-07-13T10:00:00.000Z') // Mon 15:30 IST
  })

  it('rolls to the next weekday when now is past the cutoff', () => {
    // Mon 2026-07-13 16:30 IST (11:00 UTC)
    const now = new Date('2026-07-13T11:00:00Z')
    const f = nextFireTime('15:30', 'weekdays', now)!
    expect(f.toISOString()).toBe('2026-07-14T10:00:00.000Z') // Tue 15:30 IST
  })

  it('skips the weekend in weekdays mode (Fri → Mon)', () => {
    // Fri 2026-07-17 16:30 IST (11:00 UTC)
    const now = new Date('2026-07-17T11:00:00Z')
    const f = nextFireTime('15:30', 'weekdays', now)!
    expect(f.toISOString()).toBe('2026-07-20T10:00:00.000Z') // Mon 15:30 IST
  })

  it('includes the weekend in daily mode (Fri → Sat)', () => {
    const now = new Date('2026-07-17T11:00:00Z')
    const f = nextFireTime('15:30', 'daily', now)!
    expect(f.toISOString()).toBe('2026-07-18T10:00:00.000Z') // Sat 15:30 IST
  })

  it('is strictly in the future — exactly at the cutoff rolls forward', () => {
    // Mon 2026-07-13 15:30:00 IST (10:00 UTC) exactly
    const now = new Date('2026-07-13T10:00:00Z')
    const f = nextFireTime('15:30', 'weekdays', now)!
    expect(f.toISOString()).toBe('2026-07-14T10:00:00.000Z') // next day
  })

  it('honours a different time', () => {
    // 09:00 IST == 03:30 UTC
    const now = new Date('2026-07-13T00:00:00Z')
    const f = nextFireTime('09:00', 'weekdays', now)!
    expect(f.toISOString()).toBe('2026-07-13T03:30:00.000Z')
  })

  it('returns null for an invalid time', () => {
    expect(nextFireTime('25:00', 'weekdays', new Date('2026-07-13T00:00:00Z'))).toBeNull()
    expect(nextFireTime('nope', 'daily', new Date('2026-07-13T00:00:00Z'))).toBeNull()
  })
})
