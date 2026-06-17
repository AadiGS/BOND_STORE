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
): { label: string; short: string } => {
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
