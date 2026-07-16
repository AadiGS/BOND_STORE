/**
 * Pure IST scheduling math for the price-refresh scheduler.
 *
 * India observes no DST, so IST is a fixed UTC+5:30 offset — the next fire time
 * can be computed exactly without a cron library or timezone database. Kept in
 * its own module (no side-effecting imports) so it is trivially unit-testable.
 */

export const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000 // UTC+5:30

/**
 * The next real (UTC) instant at which IST wall-clock is `HH:MM` on an allowed
 * day, strictly after `now`. `days` is 'daily' (every day) or anything else
 * (Mon–Fri). Returns null for an invalid `runTimeIst`.
 */
export const nextFireTime = (
  runTimeIst: string,
  days: string,
  now: Date = new Date(),
): Date | null => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(runTimeIst)
  if (!m) return null
  const hour = Number(m[1])
  const minute = Number(m[2])

  // A Date whose UTC fields represent the current IST wall clock.
  const istNow = new Date(now.getTime() + IST_OFFSET_MS)
  for (let i = 0; i < 8; i++) {
    // Candidate IST wall-clock instant (held in UTC fields).
    const candIst = new Date(
      Date.UTC(
        istNow.getUTCFullYear(),
        istNow.getUTCMonth(),
        istNow.getUTCDate() + i,
        hour,
        minute,
        0,
        0,
      ),
    )
    const weekday = candIst.getUTCDay() // 0=Sun .. 6=Sat, in IST
    const allowed = days === 'daily' || (weekday >= 1 && weekday <= 5)
    // Convert the IST wall clock back to the real UTC instant.
    const utcInstant = new Date(candIst.getTime() - IST_OFFSET_MS)
    if (allowed && utcInstant.getTime() > now.getTime()) return utcInstant
  }
  return null
}
