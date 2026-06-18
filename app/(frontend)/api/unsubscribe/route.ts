import { NextResponse, type NextRequest } from 'next/server'

import { verifyUnsubscribeToken } from '@/lib/lead-token'
import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get('token') ?? ''
  const parsed = verifyUnsubscribeToken(token)
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin

  if (!parsed) {
    return NextResponse.redirect(`${siteUrl}/unsubscribed?status=invalid`)
  }

  try {
    const payload = await getPayloadClient()
    const lead = await payload.findByID({
      collection: 'leads',
      id: parsed.leadId,
      depth: 0,
    })
    const leadEmail = (lead as { email?: string } | undefined)?.email
    if (!leadEmail || leadEmail.toLowerCase() !== parsed.email.toLowerCase()) {
      return NextResponse.redirect(`${siteUrl}/unsubscribed?status=mismatch`)
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (payload.update as (a: any) => Promise<unknown>)({
      collection: 'leads',
      id: parsed.leadId,
      data: {
        consentMarketingGiven: false,
        consentWhatsappGiven: false,
        consentWithdrawnAt: new Date().toISOString(),
        consentWithdrawalReason: 'Self-service unsubscribe',
      },
      overrideAccess: true,
    })

    logger.info({ leadId: parsed.leadId }, 'Lead unsubscribed via token.')
    return NextResponse.redirect(`${siteUrl}/unsubscribed?status=ok`)
  } catch (err) {
    logger.error({ err, leadId: parsed.leadId }, 'Unsubscribe failed.')
    return NextResponse.redirect(`${siteUrl}/unsubscribed?status=error`)
  }
}
