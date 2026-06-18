import { createHmac, timingSafeEqual } from 'crypto'

/**
 * HMAC-signed unsubscribe token. Payload = { leadId, email }.
 * Format: `${base64url(json)}.${hexHmac}`. Verification rejects mismatched MAC.
 */

type Payload = { leadId: string; email: string }

const secret = (): string => {
  const s = process.env.PAYLOAD_SECRET
  if (!s) throw new Error('PAYLOAD_SECRET is required to sign / verify tokens')
  return s
}

export const signUnsubscribeToken = (payload: Payload): string => {
  const json = JSON.stringify(payload)
  const b64 = Buffer.from(json, 'utf-8').toString('base64url')
  const mac = createHmac('sha256', secret()).update(json).digest('hex')
  return `${b64}.${mac}`
}

export const verifyUnsubscribeToken = (token: string): Payload | null => {
  const dot = token.indexOf('.')
  if (dot <= 0) return null
  const b64 = token.slice(0, dot)
  const providedMac = token.slice(dot + 1)
  let json: string
  try {
    json = Buffer.from(b64, 'base64url').toString('utf-8')
  } catch {
    return null
  }
  let expectedMac: string
  try {
    expectedMac = createHmac('sha256', secret()).update(json).digest('hex')
  } catch {
    return null
  }
  if (providedMac.length !== expectedMac.length) return null
  try {
    if (
      !timingSafeEqual(
        Buffer.from(providedMac, 'hex'),
        Buffer.from(expectedMac, 'hex'),
      )
    ) {
      return null
    }
  } catch {
    return null
  }
  try {
    const obj = JSON.parse(json) as unknown
    if (
      obj &&
      typeof obj === 'object' &&
      typeof (obj as Payload).leadId === 'string' &&
      typeof (obj as Payload).email === 'string'
    ) {
      return obj as Payload
    }
  } catch {
    // fall through
  }
  return null
}
