import { promises as fs } from 'node:fs'
import path from 'node:path'

import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFEmbeddedPage,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib'
import type { Payload } from 'payload'

import { logger } from './logger'

/* ─────────────── Layout constants (A4) ─────────────── */

const A4_W = 595.28
const A4_H = 841.89
const MM = 2.834645
// Margins clear the Satyakii letterhead artwork (header band ~118pt from top,
// footer band ~88pt from bottom) with comfortable padding so the bill body
// always sits squarely inside the white space.
const SAFE = {
  top: 160,
  bottom: 140,
  left: 18 * MM,
  right: 18 * MM,
}

const INR = (n: number): string =>
  'Rs. ' +
  (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const fmtDate = (d: string | Date | null | undefined): string => {
  if (!d) return '—'
  const dt = new Date(d)
  return Number.isNaN(dt.getTime())
    ? '—'
    : dt.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
}

/* ─────────────── Types ─────────────── */

type InvoiceDoc = Record<string, unknown> & {
  id: string | number
  invoiceNumber: string
  invoiceDate: string
  customer: Record<string, unknown>
  lineItems: Array<Record<string, unknown>>
  subtotal: number
  totalCommission: number
  taxes: { gstApplicable?: boolean; gstPercent?: number; gstAmount?: number }
  grandTotal: number
  notes?: string
}

type MediaPointer =
  | { id?: string | number; url?: string; filename?: string }
  | string
  | number
  | null

type Settings = Record<string, unknown> & {
  // New SecureMedia pointers (preferred).
  letterheadSecure?: MediaPointer
  signatureSecure?: MediaPointer
  // Legacy public-Media pointers (read-only deprecation path).
  letterhead?: MediaPointer
  signature?: MediaPointer
  firmGstin?: string
  panNumber?: string
  defaultTerms?: string
  bankDetails?: Record<string, string>
}

/* ─────────────── Media resolver ─────────────── */

// Resolve from the runtime working directory (project root), NOT from this
// module's path via import.meta.url — under a bundled production build the
// module no longer sits in <project>/lib, so a module-relative path would miss
// the letterhead/signature. process.cwd() matches where Payload's upload
// adapter actually writes files, and mirrors the secure-media download route.
const MEDIA_DIR = path.resolve(process.cwd(), 'public', 'uploads')
const SECURE_DIR = path.resolve(process.cwd(), 'private-uploads', 'secure')

/**
 * Resolve a media pointer to bytes on disk. Reads from secure-media if the
 * caller passes a secure-media collection slug; otherwise falls back to the
 * public Media collection. Used for letterhead + signature only — both render
 * server-side into the generated PDF.
 */
const loadMediaBytes = async (
  payload: Payload,
  mediaRef: unknown,
  collection: 'media' | 'secure-media' = 'media',
): Promise<Buffer | null> => {
  if (!mediaRef) return null
  const id =
    typeof mediaRef === 'object' && mediaRef !== null
      ? (mediaRef as { id?: string | number }).id
      : (mediaRef as string | number)
  if (id == null) return null
  try {
    const doc = (await payload.findByID({
      collection,
      id,
      depth: 0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any)) as { filename?: string }
    if (!doc.filename) return null
    const base = collection === 'secure-media' ? SECURE_DIR : MEDIA_DIR
    const absPath = path.join(base, doc.filename)
    return await fs.readFile(absPath)
  } catch (err) {
    logger.warn(
      { err, mediaRef, collection },
      'loadMediaBytes: could not read media file',
    )
    return null
  }
}

/* ─────────────── Drawing helpers ─────────────── */

const sanitizeForWinAnsi = (s: string): string =>
  s
    .replace(/₹/g, 'Rs.')
    .replace(/[^\x00-\xFF]/g, '?')

const drawText = (
  page: PDFPage,
  text: string,
  opts: {
    x: number
    y: number
    size?: number
    font: PDFFont
    color?: [number, number, number]
    maxWidth?: number
  },
) => {
  page.drawText(sanitizeForWinAnsi(text), {
    x: opts.x,
    y: opts.y,
    size: opts.size ?? 9,
    font: opts.font,
    color: opts.color
      ? rgb(opts.color[0], opts.color[1], opts.color[2])
      : rgb(0.13, 0.16, 0.27),
    maxWidth: opts.maxWidth,
  })
}

const wrapLines = (
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] => {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w
    if (font.widthOfTextAtSize(test, size) > maxWidth) {
      if (cur) lines.push(cur)
      cur = w
    } else {
      cur = test
    }
  }
  if (cur) lines.push(cur)
  return lines
}

/* ─────────────── Public API ─────────────── */

export const generateInvoicePDF = async (
  invoiceId: string | number,
  payload: Payload,
): Promise<{ bytes: Uint8Array; filename: string }> => {
  const invoice = (await payload.findByID({
    collection: 'invoices',
    id: invoiceId,
    depth: 2,
  })) as unknown as InvoiceDoc
  const settings = (await payload.findGlobal({
    slug: 'invoice-settings',
    depth: 2,
  })) as unknown as Settings

  // Prefer the SecureMedia pointers (post-migration). Fall back to the
  // legacy public-Media pointers so a half-migrated environment still renders
  // a letterhead; the migration script clears the legacy fields when it's
  // done.
  const [letterheadBytes, signatureBytes] = await Promise.all([
    settings.letterheadSecure
      ? loadMediaBytes(payload, settings.letterheadSecure, 'secure-media')
      : loadMediaBytes(payload, settings.letterhead, 'media'),
    settings.signatureSecure
      ? loadMediaBytes(payload, settings.signatureSecure, 'secure-media')
      : loadMediaBytes(payload, settings.signature, 'media'),
  ])

  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const italic = await pdf.embedFont(StandardFonts.HelveticaOblique)

  // Letterhead can be either a PDF (preferred — keeps header/footer text
  // selectable) or a raster image (PNG/JPG). Detect by magic bytes.
  let letterheadImage: PDFImage | null = null
  let letterheadPage: PDFEmbeddedPage | null = null
  if (letterheadBytes) {
    const isPdf =
      letterheadBytes[0] === 0x25 && // %
      letterheadBytes[1] === 0x50 && // P
      letterheadBytes[2] === 0x44 && // D
      letterheadBytes[3] === 0x46 //   F
    try {
      if (isPdf) {
        const [embedded] = await pdf.embedPdf(letterheadBytes, [0])
        letterheadPage = embedded ?? null
      } else {
        letterheadImage =
          letterheadBytes[0] === 0x89
            ? await pdf.embedPng(letterheadBytes)
            : await pdf.embedJpg(letterheadBytes)
      }
    } catch (err) {
      logger.warn(
        { err },
        'invoice-pdf: letterhead embed failed — proceeding without background',
      )
    }
  }
  let signature: PDFImage | null = null
  if (signatureBytes) {
    try {
      signature =
        signatureBytes[0] === 0x89
          ? await pdf.embedPng(signatureBytes)
          : await pdf.embedJpg(signatureBytes)
    } catch {
      signature = null
    }
  }

  let page = pdf.addPage([A4_W, A4_H])
  const drawLetterhead = () => {
    if (letterheadPage) {
      page.drawPage(letterheadPage, {
        x: 0,
        y: 0,
        width: A4_W,
        height: A4_H,
      })
    } else if (letterheadImage) {
      page.drawImage(letterheadImage, {
        x: 0,
        y: 0,
        width: A4_W,
        height: A4_H,
      })
    }
  }
  drawLetterhead()

  let cursorY = A4_H - SAFE.top

  drawText(page, 'TAX INVOICE', {
    x: SAFE.left,
    y: cursorY,
    size: 14,
    font: bold,
  })
  drawText(page, `#${invoice.invoiceNumber}`, {
    x:
      A4_W -
      SAFE.right -
      bold.widthOfTextAtSize(`#${invoice.invoiceNumber}`, 12),
    y: cursorY,
    size: 12,
    font: bold,
  })
  cursorY -= 14
  drawText(page, `Date: ${fmtDate(invoice.invoiceDate)}`, {
    x:
      A4_W -
      SAFE.right -
      font.widthOfTextAtSize(`Date: ${fmtDate(invoice.invoiceDate)}`, 9),
    y: cursorY,
    font,
  })
  cursorY -= 22

  const colW = (A4_W - SAFE.left - SAFE.right - 20) / 2
  const billToY = cursorY
  const customer = invoice.customer
  drawText(page, 'BILL TO', {
    x: SAFE.left,
    y: billToY,
    size: 8,
    font: bold,
    color: [0.45, 0.45, 0.5],
  })
  let cy = billToY - 12
  drawText(page, String(customer.name ?? ''), {
    x: SAFE.left,
    y: cy,
    size: 11,
    font: bold,
  })
  cy -= 12
  if (customer.billingAddress) {
    for (const line of String(customer.billingAddress).split(/\n/)) {
      drawText(page, line, { x: SAFE.left, y: cy, font, maxWidth: colW })
      cy -= 11
    }
  }
  if (customer.phone) {
    drawText(page, `Phone: ${customer.phone}`, { x: SAFE.left, y: cy, font })
    cy -= 11
  }
  if (customer.email) {
    drawText(page, `Email: ${customer.email}`, { x: SAFE.left, y: cy, font })
    cy -= 11
  }
  if (customer.panNumber) {
    drawText(page, `PAN: ${customer.panNumber}`, { x: SAFE.left, y: cy, font })
    cy -= 11
  }
  if (customer.gstin) {
    drawText(page, `GSTIN: ${customer.gstin}`, { x: SAFE.left, y: cy, font })
    cy -= 11
  }

  const rightColX = SAFE.left + colW + 20
  let fy = billToY
  drawText(page, 'FROM', {
    x: rightColX,
    y: fy,
    size: 8,
    font: bold,
    color: [0.45, 0.45, 0.5],
  })
  fy -= 12
  if (settings.firmGstin) {
    drawText(page, `GSTIN: ${settings.firmGstin}`, {
      x: rightColX,
      y: fy,
      font,
    })
    fy -= 11
  }
  if (settings.panNumber) {
    drawText(page, `PAN: ${settings.panNumber}`, {
      x: rightColX,
      y: fy,
      font,
    })
    fy -= 11
  }

  cursorY = Math.min(cy, fy) - 14

  const tableTop = cursorY
  // Column widths sized for Indian currency strings up to "Rs. XX,XX,XXX.XX"
  // (~78pt at 9pt Helvetica). Total of widths = 493pt = A4_W - SAFE.left - SAFE.right.
  const W = { sno: 22, name: 180, qty: 35, price: 82, comm: 82, total: 92 }
  const cols = [
    { key: 'sno', label: '#', x: SAFE.left, w: W.sno, align: 'left' as const },
    {
      key: 'name',
      label: 'Description',
      x: SAFE.left + W.sno,
      w: W.name,
      align: 'left' as const,
    },
    {
      key: 'qty',
      label: 'Qty',
      x: SAFE.left + W.sno + W.name,
      w: W.qty,
      align: 'right' as const,
    },
    {
      key: 'price',
      label: 'Unit Price',
      x: SAFE.left + W.sno + W.name + W.qty,
      w: W.price,
      align: 'right' as const,
    },
    {
      key: 'comm',
      label: 'Comm.',
      x: SAFE.left + W.sno + W.name + W.qty + W.price,
      w: W.comm,
      align: 'right' as const,
    },
    {
      key: 'total',
      label: 'Line Total',
      x: SAFE.left + W.sno + W.name + W.qty + W.price + W.comm,
      w: W.total,
      align: 'right' as const,
    },
  ]

  page.drawRectangle({
    x: SAFE.left,
    y: tableTop - 16,
    width: A4_W - SAFE.left - SAFE.right,
    height: 16,
    color: rgb(0.96, 0.96, 0.98),
  })
  for (const c of cols) {
    const tx =
      c.align === 'right'
        ? c.x + c.w - bold.widthOfTextAtSize(c.label, 8) - 4
        : c.x + 4
    drawText(page, c.label, {
      x: tx,
      y: tableTop - 12,
      size: 8,
      font: bold,
      color: [0.3, 0.3, 0.4],
    })
  }
  let rowY = tableTop - 28
  const minRowY = SAFE.bottom + 140

  invoice.lineItems.forEach((it, idx) => {
    if (rowY < minRowY) {
      page = pdf.addPage([A4_W, A4_H])
      drawLetterhead()
      rowY = A4_H - SAFE.top
    }
    const name = String(it.itemName ?? '')
    const nameLines = wrapLines(name, font, 9, cols[1]!.w - 8)
    const rowH = Math.max(14, nameLines.length * 11 + 4)
    const cells: Array<[(typeof cols)[number], string]> = [
      [cols[0]!, String(idx + 1)],
      [cols[1]!, ''],
      [cols[2]!, String(it.quantity ?? 0)],
      [cols[3]!, INR(Number(it.unitPrice) || 0)],
      [cols[4]!, INR(Number(it.commission) || 0)],
      [cols[5]!, INR(Number(it.lineTotal) || 0)],
    ]
    for (const [c, v] of cells) {
      if (c.key === 'name') {
        nameLines.forEach((line, i) => {
          drawText(page, line, {
            x: c.x + 4,
            y: rowY - i * 11,
            font,
            maxWidth: c.w - 8,
          })
        })
      } else {
        const tx =
          c.align === 'right'
            ? c.x + c.w - font.widthOfTextAtSize(v, 9) - 4
            : c.x + 4
        drawText(page, v, { x: tx, y: rowY, font })
      }
    }
    let sub = ''
    if (it.itemType === 'existing_bond' || it.itemType === 'new_bond') {
      const src =
        it.itemType === 'existing_bond' ? it.bondSnapshot : it.newBondData
      const s = (src ?? {}) as Record<string, unknown>
      const bits: string[] = []
      if (s.isin) bits.push(`ISIN ${s.isin}`)
      if (s.couponRate) bits.push(`Coupon ${s.couponRate}%`)
      if (s.maturityDate)
        bits.push(`Matures ${fmtDate(s.maturityDate as string)}`)
      sub = bits.join(' · ')
    } else if (
      it.itemType === 'other_product' &&
      Array.isArray(it.extensibleFields)
    ) {
      sub = (it.extensibleFields as Array<{ label: string; value: string }>)
        .map((f) => `${f.label}: ${f.value}`)
        .join(' · ')
    }
    if (sub) {
      drawText(page, sub, {
        x: cols[1]!.x + 4,
        y: rowY - nameLines.length * 11,
        size: 7,
        font: italic,
        color: [0.5, 0.5, 0.55],
        maxWidth: cols[1]!.w - 8,
      })
    }
    rowY -= rowH + 6
  })

  rowY -= 10
  const totalsX = A4_W - SAFE.right - 220
  const drawTotalLine = (label: string, value: string, b = false) => {
    const f = b ? bold : font
    drawText(page, label, { x: totalsX, y: rowY, font: f })
    drawText(page, value, {
      x: A4_W - SAFE.right - f.widthOfTextAtSize(value, 9),
      y: rowY,
      font: f,
    })
    rowY -= 14
  }
  drawTotalLine('Subtotal', INR(invoice.subtotal))
  if (invoice.taxes?.gstApplicable) {
    drawTotalLine(
      `GST @ ${invoice.taxes.gstPercent}%`,
      INR(invoice.taxes.gstAmount ?? 0),
    )
  }
  if (invoice.totalCommission) {
    drawTotalLine(`(Commission incl.)`, INR(invoice.totalCommission))
  }
  rowY -= 4
  page.drawLine({
    start: { x: totalsX, y: rowY + 12 },
    end: { x: A4_W - SAFE.right, y: rowY + 12 },
    thickness: 0.5,
    color: rgb(0.4, 0.4, 0.5),
  })
  drawTotalLine('Grand Total', INR(invoice.grandTotal), true)

  rowY -= 10
  if (invoice.notes) {
    drawText(page, 'NOTES', {
      x: SAFE.left,
      y: rowY,
      size: 8,
      font: bold,
      color: [0.45, 0.45, 0.5],
    })
    rowY -= 12
    for (const line of wrapLines(
      invoice.notes,
      font,
      9,
      A4_W - SAFE.left - SAFE.right,
    )) {
      if (rowY < SAFE.bottom + 100) {
        page = pdf.addPage([A4_W, A4_H])
        drawLetterhead()
        rowY = A4_H - SAFE.top
      }
      drawText(page, line, { x: SAFE.left, y: rowY, font })
      rowY -= 11
    }
    rowY -= 6
  }
  if (settings.defaultTerms) {
    drawText(page, 'TERMS', {
      x: SAFE.left,
      y: rowY,
      size: 8,
      font: bold,
      color: [0.45, 0.45, 0.5],
    })
    rowY -= 12
    for (const line of String(settings.defaultTerms).split(/\n/)) {
      for (const wrapped of wrapLines(
        line,
        italic,
        8,
        A4_W - SAFE.left - SAFE.right,
      )) {
        if (rowY < SAFE.bottom + 100) {
          page = pdf.addPage([A4_W, A4_H])
          drawLetterhead()
          rowY = A4_H - SAFE.top
        }
        drawText(page, wrapped, {
          x: SAFE.left,
          y: rowY,
          size: 8,
          font: italic,
          color: [0.4, 0.4, 0.45],
        })
        rowY -= 10
      }
    }
  }

  if (signature) {
    const sigW = 100
    const sigH = (signature.height / signature.width) * sigW
    page.drawImage(signature, {
      x: A4_W - SAFE.right - sigW,
      y: SAFE.bottom + 10,
      width: sigW,
      height: sigH,
    })
  }
  page.drawLine({
    start: { x: A4_W - SAFE.right - 140, y: SAFE.bottom },
    end: { x: A4_W - SAFE.right, y: SAFE.bottom },
    thickness: 0.5,
    color: rgb(0.4, 0.4, 0.5),
  })
  drawText(page, 'Authorised Signatory', {
    x: A4_W - SAFE.right - 140,
    y: SAFE.bottom - 10,
    size: 8,
    font,
    color: [0.4, 0.4, 0.5],
  })

  const bytes = await pdf.save()
  return {
    bytes,
    filename: `${invoice.invoiceNumber}.pdf`,
  }
}
