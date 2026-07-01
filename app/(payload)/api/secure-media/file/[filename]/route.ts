/**
 * /api/secure-media/file/[filename] — auth-checked, audit-logged file
 * download endpoint for the SecureMedia collection.
 *
 * Why a custom route instead of relying on Payload's default upload route:
 *   1. Defense in depth — even if collection access were misconfigured,
 *      this handler does its own auth check first.
 *   2. Audit logging — every successful download AND every denial is
 *      written to AuditLogs with the user, role, IP, and filename.
 *   3. Cache + sniff hardening — we set Cache-Control: private, no-store
 *      and X-Content-Type-Options: nosniff on the response.
 *   4. Path-traversal hardening — the [filename] segment is validated with
 *      a strict whitelist regex before being joined to the disk path.
 *
 * Files in this collection live in <project>/private-uploads/secure/, which
 * sits OUTSIDE the Next.js public/ directory so no static-file serving can
 * leak them. The ONLY way to read these files at runtime is this handler.
 *
 * This file is at app/(payload)/api/secure-media/file/[filename]/route.ts;
 * Next.js routes literal segments before the (payload)/api/[...slug]
 * catch-all, so this handler wins for the exact URL.
 */

import { promises as fs } from 'node:fs'
import path from 'node:path'

import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

import { logAudit } from '@/lib/audit'
import { logger } from '@/lib/logger'
import { getPayloadClient } from '@/lib/payload'

type Params = { params: Promise<{ filename: string }> }

const ALLOWED_ROLES = new Set(['super_admin', 'sales'])

// Whitelist: alphanumerics, dot, dash, underscore. NO slashes, NO encoded
// traversal sequences. Anything outside this regex is rejected before we
// touch the filesystem.
const FILENAME_REGEX = /^[A-Za-z0-9._-]+$/

const SECURE_DIR = path.resolve(
  process.cwd(),
  'private-uploads',
  'secure',
)

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
}

function secureHeaders(): Record<string, string> {
  return {
    // Authenticated content — must not be cached by any shared proxy / CDN.
    'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
    Pragma: 'no-cache',
    Expires: '0',
    'X-Content-Type-Options': 'nosniff',
    // Defence against opportunistic iframe-embed of an invoice PDF.
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  }
}

export async function GET(_req: Request, { params }: Params) {
  const { filename } = await params
  const reqHeaders = await headers()

  // 1. Path-traversal / illegal filename guard. We refuse before any I/O
  //    so an attacker can't probe disk paths even with bogus auth.
  if (!filename || !FILENAME_REGEX.test(filename)) {
    logger.warn({ filename }, 'secure-media: rejected illegal filename')
    return NextResponse.json(
      { error: 'invalid_filename' },
      { status: 400, headers: secureHeaders() },
    )
  }

  // 2. Auth. Use Payload's session resolution so we honour the same cookie
  //    the admin UI uses.
  const payload = await getPayloadClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auth = await (payload as any).auth({ headers: reqHeaders })
  const user = auth?.user as
    | { id: string | number; email?: string; role?: string }
    | null
    | undefined

  // Audit on the way out — both success and denial use the same shape so
  // a single query can surface "who tried what". req={headers} lets the
  // shared logAudit helper pull IP + UA from the same source as login hooks.
  const auditDenied = (reason: string) => {
    logAudit(payload, {
      eventType: 'access_denied',
      user: user ?? null,
      req: { headers: reqHeaders },
      targetCollection: 'secure-media',
      targetDisplay: filename,
      description: reason,
      metadata: { filename, requestPath: `/api/secure-media/file/${filename}` },
    })
  }

  if (!user) {
    auditDenied('Unauthenticated secure-media download attempt')
    return NextResponse.json(
      { error: 'unauthorised' },
      { status: 401, headers: secureHeaders() },
    )
  }

  if (!user.role || !ALLOWED_ROLES.has(user.role)) {
    auditDenied(
      `Role "${user.role ?? 'none'}" denied for secure-media download`,
    )
    return NextResponse.json(
      { error: 'forbidden' },
      { status: 403, headers: secureHeaders() },
    )
  }

  // 3. Verify the file is registered in the SecureMedia collection. This
  //    keeps us from accidentally serving anything that's on disk but
  //    not tracked (orphaned/leftover files).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const found = await (payload as any).find({
    collection: 'secure-media',
    where: { filename: { equals: filename } },
    limit: 1,
    depth: 0,
  })
  const doc = (found.docs?.[0] ?? null) as
    | {
        id: string | number
        filename?: string
        mimeType?: string
        documentType?: string
        alt?: string
      }
    | null

  if (!doc) {
    auditDenied('Secure file not found in collection (possible stale URL)')
    return NextResponse.json(
      { error: 'not_found' },
      { status: 404, headers: secureHeaders() },
    )
  }

  // 4. Resolve the disk path and enforce that it sits within SECURE_DIR.
  //    Belt + braces — the regex guard above already rejects ".." but we
  //    re-check here in case the regex is ever loosened.
  const abs = path.resolve(SECURE_DIR, filename)
  if (!abs.startsWith(SECURE_DIR + path.sep) && abs !== SECURE_DIR) {
    auditDenied('Resolved path escaped private-uploads/secure')
    return NextResponse.json(
      { error: 'forbidden' },
      { status: 403, headers: secureHeaders() },
    )
  }

  // 5. Read + stream.
  let bytes: Buffer
  try {
    bytes = await fs.readFile(abs)
  } catch (err) {
    logger.warn({ err, abs }, 'secure-media: file missing on disk')
    return NextResponse.json(
      { error: 'not_found' },
      { status: 404, headers: secureHeaders() },
    )
  }

  // 6. Success audit.
  logAudit(payload, {
    eventType: 'secure_file_access',
    user,
    req: { headers: reqHeaders },
    targetCollection: 'secure-media',
    targetId: doc.id,
    targetDisplay: filename,
    description: `Downloaded ${filename}`,
    metadata: {
      filename,
      documentType: doc.documentType,
      bytes: bytes.byteLength,
    },
  })

  const ext = path.extname(filename).toLowerCase()
  const mime =
    (doc.mimeType as string | undefined) ||
    MIME_BY_EXT[ext] ||
    'application/octet-stream'

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      ...secureHeaders(),
      'Content-Type': mime,
      'Content-Length': String(bytes.byteLength),
      // inline so the browser opens the PDF in a tab; the React Download
      // button uses an <a download> attribute to force-save when needed.
      'Content-Disposition': `inline; filename="${filename}"`,
    },
  })
}
