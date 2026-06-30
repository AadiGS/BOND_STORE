import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

import { logAudit } from '@/lib/audit'
import { generateInvoicePDF } from '@/lib/invoice-pdf'
import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'

type Params = { params: Promise<{ id: string }> }

const ALLOWED_ROLES = new Set(['super_admin', 'sales'])

export async function POST(_req: Request, { params }: Params) {
  const { id } = await params
  const payload = await getPayloadClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auth = await (payload as any).auth({ headers: await headers() })
  const user = auth?.user as
    | { id: string | number; email?: string; role?: string }
    | null
    | undefined
  if (!user) {
    return NextResponse.json({ error: 'unauthorised' }, { status: 401 })
  }
  if (!user.role || !ALLOWED_ROLES.has(user.role)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  try {
    const { bytes, filename } = await generateInvoicePDF(id, payload)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const media = (await (payload as any).create({
      collection: 'media',
      data: { alt: `Invoice ${filename}` },
      file: {
        data: Buffer.from(bytes),
        mimetype: 'application/pdf',
        name: filename,
        size: bytes.byteLength,
      },
      user,
    })) as { id: string | number; url?: string; filename?: string }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updated = (await (payload as any).update({
      collection: 'invoices',
      id,
      data: {
        pdf: media.id,
        status: 'generated',
        generatedAt: new Date().toISOString(),
        generatedBy: user.id,
      },
      user,
    })) as { invoiceNumber: string }

    logAudit(payload, {
      eventType: 'invoice_generated',
      user,
      targetCollection: 'invoices',
      targetId: id,
      targetDisplay: updated.invoiceNumber,
      description: `Generated PDF for ${updated.invoiceNumber}`,
    })

    return NextResponse.json({
      ok: true,
      invoiceId: id,
      mediaId: media.id,
      url: media.url ?? null,
      filename: media.filename ?? filename,
    })
  } catch (err) {
    logger.error({ err, invoiceId: id }, 'generate-pdf: failed')
    return NextResponse.json(
      {
        error: 'pdf_generation_failed',
        message: (err as Error)?.message,
      },
      { status: 500 },
    )
  }
}
