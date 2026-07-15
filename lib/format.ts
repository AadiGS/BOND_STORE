/**
 * Display helpers shared across product card / detail pages. Pure functions.
 */

export const formatINR = (n: number | null | undefined, opts?: {
  digits?: number
  short?: boolean
}): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  const digits = opts?.digits ?? 0
  return n.toLocaleString('en-IN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })
}

export const formatPct = (n: number | null | undefined, digits = 2): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return n.toFixed(digits)
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export const formatMonthYear = (d: string | Date | null | undefined): string => {
  if (!d) return '—'
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return '—'
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export const formatDay = (d: string | Date | null | undefined): string => {
  if (!d) return '—'
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return '—'
  return `${date.getDate().toString().padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** Human readable tenure from days remaining. */
export const formatTenure = (days?: number | null): string => {
  if (days == null || Number.isNaN(days)) return '—'
  if (days < 0) return 'Matured'
  if (days < 31) return `${days}d`
  if (days < 365) {
    const months = Math.round(days / 30.4)
    return `${months}m`
  }
  const years = Math.floor(days / 365)
  const remMonths = Math.round((days - years * 365) / 30.4)
  return remMonths > 0 ? `${years}y ${remMonths}m` : `${years}y`
}

export const payoutLabel = (
  freq?: string | null,
  payoutStructure?: string | null,
): { label: string; short: string } => {
  // Zero-coupon and cumulative bonds have no periodic payout — the entire
  // return is realised at maturity. Show that instead of a frequency (which
  // is null for these), so the card doesn't render a meaningless dash.
  if (payoutStructure === 'zero_coupon' || payoutStructure === 'cumulative') {
    return { label: 'At Maturity', short: 'Mat' }
  }
  switch (freq) {
    case 'monthly':
      return { label: 'Monthly', short: 'M' }
    case 'quarterly':
      return { label: 'Quarterly', short: 'Q' }
    case 'semi_annual':
      return { label: 'Semi-annual', short: 'SA' }
    case 'annual':
      return { label: 'Annual', short: 'A' }
    default:
      return { label: '—', short: '—' }
  }
}

/**
 * Display value + subtitle for a bond's "Coupon" stat, aware of payout
 * structure. A zero-coupon bond has no periodic coupon (its return is the
 * discount to maturity value), so showing a bare "—" reads as missing data
 * rather than an intentional structure — label it "Zero Coupon" instead.
 * A cumulative bond has a stated rate but it compounds rather than paying
 * out, so its subtitle says "compounded" not "p.a.".
 */
export const couponDisplay = (
  couponRate?: number | null,
  payoutStructure?: string | null,
): { value: string; subtitle?: string } => {
  if (payoutStructure === 'zero_coupon') {
    return { value: 'Zero Coupon' }
  }
  if (couponRate == null) return { value: '—' }
  if (payoutStructure === 'cumulative') {
    // Label as "Cumulative", NOT "compounded" — we only know the contractual
    // rate, not the compounding basis (9% annual != 9% quarterly), so we must
    // not imply a specific compounded return here. The true return is the YTM,
    // shown separately and derived from the redemption value.
    return { value: `${formatPct(couponRate, 2)}%`, subtitle: 'Cumulative' }
  }
  return { value: `${formatPct(couponRate, 2)}%`, subtitle: 'p.a.' }
}

/**
 * Human label for a cumulative bond's compounding frequency. Returns null
 * when not applicable (unset, or the "na" value) so callers can omit the row.
 */
export const compoundingLabel = (freq?: string | null): string | null => {
  switch (freq) {
    case 'annual':
      return 'Annually'
    case 'semi_annual':
      return 'Semi-annually'
    case 'quarterly':
      return 'Quarterly'
    case 'monthly':
      return 'Monthly'
    case 'daily':
      return 'Daily'
    default:
      return null
  }
}

export const securityLabel = (
  securityType?: string | null,
  assetCoverRatio?: number | null,
): string => {
  if (securityType === 'secured') {
    return assetCoverRatio
      ? `Secured (${assetCoverRatio}x cover)`
      : 'Secured'
  }
  if (securityType === 'unsecured') return 'Unsecured'
  return '—'
}
