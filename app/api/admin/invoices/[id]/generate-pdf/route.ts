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

    // Write into the auth-gated SecureMedia collection. The file lands in
    // private-uploads/secure/ and is only retrievable via the auth-checked
    // route handler at /api/secure-media/file/<filename>.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const secureFile = (await (payload as any).create({
      collection: 'secure-media',
      data: {
        alt: `Invoice ${filename}`,
        documentType: 'invoice',
        relatedInvoice: id,
      },
      file: {
        data: Buffer.from(bytes),
        mimetype: 'application/pdf',
        name: filename,
        size: bytes.byteLength,
      },
      user,
    })) as { id: string | number; filename?: string }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updated = (await (payload as any).update({
      collection: 'invoices',
      id,
      data: {
        pdfFile: secureFile.id,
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
      mediaId: secureFile.id,
      // Build the secure URL — the file IS NOT served by Payload's default
      // upload handler because it lives outside public/. The client must hit
      // the auth-checked route below.
      url: `/api/secure-media/file/${secureFile.filename ?? filename}`,
      filename: secureFile.filename ?? filename,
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
