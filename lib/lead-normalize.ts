/**
 * Normalize Indian phone numbers to +91XXXXXXXXXX canonical form.
 *
 * Accepts:
 *  - 9820176774 (10 digits)
 *  - 919820176774 (12 digits with country code)
 *  - +919820176774 (with leading +)
 *  - 09820176774 (with leading 0)
 *  - 0091 9820176774 (with leading 0091)
 *  - any of the above with spaces, dashes, parens
 *
 * Returns null when the input doesn't look like an Indian mobile.
 * Mobile rule: 10-digit core must start with 6, 7, 8, or 9.
 */
export const normalizeIndianPhone = (input: string): string | null => {
  if (!input) return null
  let digits = input.replace(/\D+/g, '')
  if (digits.startsWith('0091')) digits = digits.slice(4)
  else if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2)
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1)
  if (digits.length !== 10) return null
  if (!/^[6-9]\d{9}$/.test(digits)) return null
  return `+91${digits}`
}

export const isValidEmail = (s: string): boolean =>
  typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

export const isValidPincode = (s: string): boolean =>
  /^\d{6}$/.test(s)
