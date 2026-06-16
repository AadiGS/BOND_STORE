const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Validator = (
  value: string | string[] | null | undefined,
) => true | string

export const validateHexColor: Validator = (value) => {
  if (value === null || value === undefined || value === '') return true
  if (typeof value === 'string' && HEX_COLOR.test(value)) return true
  return 'Must be a 6-character hex color, e.g. #1A2B6D'
}

export const validateRequiredEmail: Validator = (value) => {
  if (typeof value !== 'string' || value.length === 0) return 'Email is required'
  return EMAIL.test(value) ? true : 'Invalid email format'
}

export const validateMaxLen =
  (max: number): Validator =>
  (value) => {
    if (typeof value !== 'string') return true
    if (value.length > max) return `Must be ${max} characters or fewer (currently ${value.length})`
    return true
  }

export const validateCtaLabel: Validator = (value) => {
  if (typeof value !== 'string') return true
  if (/\b(buy|purchase|order)\b/i.test(value)) {
    return 'CTA label must not contain "buy", "purchase", or "order". Use "Enquire Now" or similar non-transactional language.'
  }
  return true
}
