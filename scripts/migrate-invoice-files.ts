/**
 * One-time migration: move sensitive files out of the public-readable Media
 * collection into the auth-gated SecureMedia collection.
 *
 * What gets moved
 * ---------------
 *   1. Every Invoice's legacy `pdf` (relationTo: 'media') pointer →
 *      `pdfFile`  (relationTo: 'secure-media').
 *   2. Every Media doc whose `alt` begins with "Invoice " — these were
 *      created by the generate-pdf endpoint before this fix shipped.
 *      Migrated even if their invoice link is orphaned.
 *   3. InvoiceSettings global's `letterhead` → `letterheadSecure`, and
 *      `signature` → `signatureSecure`.
 *
 * For each candidate:
 *   - Read the bytes from public/uploads/<filename>
 *   - Create a new SecureMedia doc with the same bytes (writes to
 *     private-uploads/secure/<filename>)
 *   - Repoint the parent record (Invoice or InvoiceSettings global) at the
 *     new SecureMedia id
 *   - Clear the legacy media pointer
 *   - Delete the legacy Media doc (which also unlinks the file from
 *     public/uploads/)
 *
 * Idempotency
 * -----------
 *   Re-running is safe:
 *     - Invoices that already have `pdfFile` set are skipped.
 *     - Media docs already migrated will not be found (the create+delete
 *       sequence removed them).
 *     - InvoiceSettings is only updated if `letterheadSecure` is unset.
 *
 * Usage
 * -----
 *   pnpm migrate:secure-files
 *
 * Run ONCE per environment after deploying the SecureMedia change.
 */
import 'dotenv/config'
import { promises as fs } from 'node:fs'
import path from 'node:path'

import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

type AnyDoc = Record<string, unknown>

const PUBLIC_UPLOADS = path.resolve(process.cwd(), 'public', 'uploads')

async function readBytes(filename: string): Promise<Buffer | null> {
  const abs = path.join(PUBLIC_UPLOADS, filename)
  try {
    return await fs.readFile(abs)
  } catch (err) {
    logger.warn(
      { err, filename },
      'migrate: source file missing on disk, skipping',
    )
    return null
  }
}

function mimeFor(filename: string): string {
  const ext = path.extname(filename).toLowerCase()
  if (ext === '.pdf') return 'application/pdf'
  if (ext === '.png') return 'image/png'
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  return 'application/octet-stream'
}

async function moveOneToSecure(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any,
  mediaDoc: {
    id: string | number
    filename?: string
    mimeType?: string
    alt?: string
  },
  documentType: 'invoice' | 'letterhead' | 'customer_document',
  relatedInvoice?: string | number,
): Promise<{ id: string | number; filename: string } | null> {
  if (!mediaDoc.filename) {
    logger.warn(
      { mediaId: mediaDoc.id },
      'migrate: media doc has no filename, skipping',
    )
    return null
  }
  const bytes = await readBytes(mediaDoc.filename)
  if (!bytes) return null

  const created = (await payload.create({
    collection: 'secure-media',
    data: {
      alt: mediaDoc.alt ?? mediaDoc.filename,
      documentType,
      ...(relatedInvoice ? { relatedInvoice } : {}),
    },
    file: {
      data: bytes,
      mimetype: mediaDoc.mimeType ?? mimeFor(mediaDoc.filename),
      name: mediaDoc.filename,
      size: bytes.byteLength,
    },
  })) as { id: string | number; filename?: string }

  return {
    id: created.id,
    filename: created.filename ?? mediaDoc.filename,
  }
}

async function migrateInvoices(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any,
): Promise<{ migrated: number; skipped: number; failed: number }> {
  // Find every invoice with a legacy pdf pointer but no secure pdfFile yet.
  const candidates = await payload.find({
    collection: 'invoices',
    where: {
      and: [
        { pdf: { exists: true } },
        { pdfFile: { exists: false } },
      ],
    },
    limit: 1000,
    depth: 1,
  })

  let migrated = 0
  let skipped = 0
  let failed = 0

  for (const inv of candidates.docs as AnyDoc[]) {
    const invId = inv.id as string | number
    const legacyPdf = inv.pdf as
      | { id: string | number; filename?: string; mimeType?: string; alt?: string }
      | string
      | number
      | null
    if (!legacyPdf) {
      skipped++
      continue
    }

    let mediaDoc:
      | {
          id: string | number
          filename?: string
          mimeType?: string
          alt?: string
        }
      | null
    if (typeof legacyPdf === 'object') {
      mediaDoc = legacyPdf
    } else {
      try {
        mediaDoc = (await payload.findByID({
          collection: 'media',
          id: legacyPdf,
          depth: 0,
        })) as typeof mediaDoc
      } catch {
        mediaDoc = null
      }
    }
    if (!mediaDoc) {
      logger.warn(
        { invoiceId: invId },
        'migrate: pdf media id not found, clearing legacy pointer',
      )
      await payload.update({
        collection: 'invoices',
        id: invId,
        data: { pdf: null },
      })
      skipped++
      continue
    }

    try {
      const moved = await moveOneToSecure(
        payload,
        mediaDoc,
        'invoice',
        invId,
      )
      if (!moved) {
        failed++
        continue
      }

      await payload.update({
        collection: 'invoices',
        id: invId,
        data: {
          pdfFile: moved.id,
          pdf: null,
        },
      })

      // Delete the legacy media doc; Payload removes the file from
      // public/uploads/ in afterDelete.
      try {
        await payload.delete({
          collection: 'media',
          id: mediaDoc.id,
        })
      } catch (err) {
        logger.warn(
          { err, mediaId: mediaDoc.id },
          'migrate: could not delete legacy media doc — manual cleanup needed',
        )
      }

      migrated++
      logger.info(
        {
          invoiceId: invId,
          filename: moved.filename,
        },
        'migrate: invoice PDF moved to SecureMedia',
      )
    } catch (err) {
      failed++
      logger.error(
        { err, invoiceId: invId },
        'migrate: failed to move invoice PDF',
      )
    }
  }

  return { migrated, skipped, failed }
}

async function migrateOrphanInvoicePdfs(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any,
): Promise<{ migrated: number; failed: number }> {
  // Media docs created by the generate endpoint have alt prefixed with
  // "Invoice ". Anything still in Media with that prefix is an orphan
  // (its invoice no longer references it, OR the invoice doesn't exist).
  const orphans = await payload.find({
    collection: 'media',
    where: {
      alt: { like: 'Invoice ' },
    },
    limit: 1000,
    depth: 0,
  })

  let migrated = 0
  let failed = 0

  for (const m of orphans.docs as Array<{
    id: string | number
    filename?: string
    mimeType?: string
    alt?: string
  }>) {
    try {
      const moved = await moveOneToSecure(payload, m, 'invoice')
      if (!moved) {
        failed++
        continue
      }
      await payload.delete({ collection: 'media', id: m.id })
      migrated++
      logger.info(
        { filename: moved.filename, mediaId: m.id },
        'migrate: orphan invoice PDF moved to SecureMedia',
      )
    } catch (err) {
      failed++
      logger.error(
        { err, mediaId: m.id },
        'migrate: failed to move orphan invoice PDF',
      )
    }
  }

  return { migrated, failed }
}

async function migrateInvoiceSettings(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any,
): Promise<{ letterhead: boolean; signature: boolean }> {
  const settings = (await payload.findGlobal({
    slug: 'invoice-settings',
    depth: 1,
  })) as AnyDoc

  const result = { letterhead: false, signature: false }

  // Letterhead
  if (!settings.letterheadSecure && settings.letterhead) {
    const lh = settings.letterhead as
      | { id: string | number; filename?: string; mimeType?: string; alt?: string }
      | string
      | number
    let mediaDoc:
      | {
          id: string | number
          filename?: string
          mimeType?: string
          alt?: string
        }
      | null
    if (typeof lh === 'object') {
      mediaDoc = lh
    } else {
      try {
        mediaDoc = (await payload.findByID({
          collection: 'media',
          id: lh,
          depth: 0,
        })) as typeof mediaDoc
      } catch {
        mediaDoc = null
      }
    }
    if (mediaDoc) {
      try {
        const moved = await moveOneToSecure(payload, mediaDoc, 'letterhead')
        if (moved) {
          await payload.updateGlobal({
            slug: 'invoice-settings',
            data: {
              letterheadSecure: moved.id,
              letterhead: null,
            },
          })
          try {
            await payload.delete({ collection: 'media', id: mediaDoc.id })
          } catch (err) {
            logger.warn(
              { err, mediaId: mediaDoc.id },
              'migrate: could not delete legacy letterhead media doc',
            )
          }
          result.letterhead = true
          logger.info(
            { filename: moved.filename },
            'migrate: letterhead moved to SecureMedia',
          )
        }
      } catch (err) {
        logger.error({ err }, 'migrate: letterhead move failed')
      }
    }
  }

  // Signature
  if (!settings.signatureSecure && settings.signature) {
    const sg = settings.signature as
      | { id: string | number; filename?: string; mimeType?: string; alt?: string }
      | string
      | number
    let mediaDoc:
      | {
          id: string | number
          filename?: string
          mimeType?: string
          alt?: string
        }
      | null
    if (typeof sg === 'object') {
      mediaDoc = sg
    } else {
      try {
        mediaDoc = (await payload.findByID({
          collection: 'media',
          id: sg,
          depth: 0,
        })) as typeof mediaDoc
      } catch {
        mediaDoc = null
      }
    }
    if (mediaDoc) {
      try {
        const moved = await moveOneToSecure(
          payload,
          mediaDoc,
          'letterhead',
        )
        if (moved) {
          await payload.updateGlobal({
            slug: 'invoice-settings',
            data: {
              signatureSecure: moved.id,
              signature: null,
            },
          })
          try {
            await payload.delete({ collection: 'media', id: mediaDoc.id })
          } catch (err) {
            logger.warn(
              { err, mediaId: mediaDoc.id },
              'migrate: could not delete legacy signature media doc',
            )
          }
          result.signature = true
          logger.info(
            { filename: moved.filename },
            'migrate: signature moved to SecureMedia',
          )
        }
      } catch (err) {
        logger.error({ err }, 'migrate: signature move failed')
      }
    }
  }

  return result
}

async function main() {
  if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
    logger.error(
      'DATABASE_URL / PAYLOAD_SECRET not set. Aborting migrate:secure-files.',
    )
    process.exit(1)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payload = await getPayload({ config: config as any })
  logger.info('migrate:secure-files: starting')

  const settingsResult = await migrateInvoiceSettings(payload)
  const invoicesResult = await migrateInvoices(payload)
  const orphansResult = await migrateOrphanInvoicePdfs(payload)

  logger.info(
    {
      settings: settingsResult,
      invoices: invoicesResult,
      orphans: orphansResult,
    },
    'migrate:secure-files: done',
  )

  process.exit(0)
}

main().catch((err) => {
  logger.error({ err }, 'migrate:secure-files: FAILED')
  process.exit(1)
})
