# Security — Tier A baseline (Phase 11)

This document inventories the security measures in place as of launch and
the procedures for rotation, incident response, and dependency upgrades.

## 1. HTTP security headers

Configured in [`next.config.mjs`](../next.config.mjs) — applied to all routes
via Next.js `async headers()`.

| Header | Value | Notes |
|---|---|---|
| Content-Security-Policy | `default-src 'self'` + per-directive carve-outs | Permissive `'unsafe-inline'` / `'unsafe-eval'` on `script-src` while Next.js dev + Payload admin require it; tighten with nonces post-launch |
| Strict-Transport-Security | `max-age=63072000; includeSubDomains; preload` | Production only; preload list submission is a manual follow-up |
| X-Frame-Options | `DENY` everywhere, `SAMEORIGIN` on `/admin/*` | Admin live preview iframes itself |
| X-Content-Type-Options | `nosniff` | |
| Referrer-Policy | `strict-origin-when-cross-origin` | |
| Permissions-Policy | `camera=(), microphone=(), geolocation=(), payment=(), …` | Restrictive defaults; opt-in additions only |

When adding any third-party script (analytics, chat widget, payment SDK),
extend the relevant CSP directive AND leave a code comment explaining why.

## 2. Rate limiting

Implemented by [`lib/rate-limit.ts`](../lib/rate-limit.ts) — in-memory per-process.

| Endpoint | Limit | Bucket key |
|---|---|---|
| `POST /api/lead-submit` | 3 / 10 min / IP | `leads:<ip>` |
| `GET /api/unsubscribe` | 5 / hour / IP | `unsubscribe:<ip>` |
| Payload admin login | 5 failed attempts → 15 min lockout per user | Built-in via `Users.auth.maxLoginAttempts` + `lockTime` |

**Production note**: in-memory means each Node process has its own counters.
On Vercel / autoscaled containers / load-balanced EC2, swap the backend to
Redis (Upstash `@upstash/ratelimit` or ioredis `INCR + EXPIRE`). The
function signature stays the same.

Search endpoints (`/bonds`, `/mutual-funds`, `/products` listings) are
GET requests served by Next.js cached server components — pre-launch we
rely on the platform layer (Cloudflare / Vercel) for DDoS protection
rather than per-route limits. Add per-IP limits if abuse appears post-launch.

## 3. Authentication hardening

In [`collections/Users.ts`](../collections/Users.ts):

| Setting | Value | Why |
|---|---|---|
| `maxLoginAttempts` | 5 | Brute-force ceiling |
| `lockTime` | 15 min | Long enough to deter, short enough not to lock real users out for half a day |
| `tokenExpiration` | 7200 s (2 h) | Admin re-auth twice a day |
| `verify` | `false` | Super admin creates accounts manually |
| `cookies.sameSite` | `Lax` | CSRF protection, allows normal navigation |
| `cookies.secure` | `true` in production | HTTPS-only cookie |
| `cookies.httpOnly` | `true` (Payload default) | JS cannot read auth cookie |

The last super_admin cannot be demoted or deleted (guard hooks in `Users.ts`).

## 4. Bot defense — lead form

Two layers:

1. **Cloudflare Turnstile** — invisible captcha, verified server-side in
   `app/(frontend)/api/lead-submit/route.ts`. Skipped if `TURNSTILE_SECRET_KEY`
   env var is missing (dev mode).
2. **Honeypot** — visually-hidden `websiteUrl` input in
   `components/lead/EnquiryForm.tsx`. Bots fill it; humans never see it.
   Server returns success but discards the submission, giving bots no
   failure signal to learn from.

## 5. HTTPS enforcement

`next.config.mjs` `async redirects()` issues 301 from `http://` → `https://`
in production when `x-forwarded-proto: http` AND the host matches
`NEXT_PUBLIC_SITE_URL`. Works behind Vercel / Cloudflare / ALB / nginx.

## 6. Secrets hygiene

| Concern | Status |
|---|---|
| `.env*` ignored by git | ✓ — verified in `.gitignore` |
| `.env.example` committed | ✓ — template for new deployments |
| Hardcoded credentials | ✓ — none found (grep clean) |
| Secrets in client bundles | ✓ — only `NEXT_PUBLIC_*` vars exposed (Turnstile site key, site URL) |

### Rotation procedure

| Secret | Rotation cadence | Steps |
|---|---|---|
| `PAYLOAD_SECRET` | On compromise only — rotating invalidates all sessions | Generate new 64-char hex; update env in prod; redeploy; all admins must log in again |
| `DATABASE_URL` password | Quarterly OR on compromise | Update password in RDS console; update `DATABASE_URL` env; redeploy |
| `TURNSTILE_SECRET_KEY` | On compromise | Generate new secret in Cloudflare dashboard; update both site key and secret env vars; redeploy |
| `SEED_*_PASSWORD` | Before production launch | DELETE the `seed:users` script run from prod; rotate any test account passwords if seeded by accident |
| SMTP credentials | Per provider policy (Gmail app passwords expire if account auth changes) | Update via admin UI → Email Settings global (super_admin only) |

## 6.5. Sensitive file storage (SecureMedia)

Added post-Phase-25 in response to a P0 audit finding: invoice PDFs and the
letterhead were previously stored in the public Media collection and reachable
without auth at `/uploads/<filename>` and `/api/media/file/<filename>`.

### Design

| | Media (`/api/media`) | SecureMedia (`/api/secure-media`) |
|---|---|---|
| Slug | `media` | `secure-media` |
| Storage | `public/uploads/` (served by Next.js statically) | `private-uploads/secure/` (OUTSIDE `public/`) |
| Read access | `readPublic` | `canAccessSecureFiles` (super_admin + sales) |
| Create / Update | `canEditContent` | `canAccessSecureFiles` |
| Delete | `superAdminOnly` | `superAdminOnly` |
| File-serving URL | Next static / `/api/media/file/X` | `/api/secure-media/file/X` (custom route) |
| File-serving auth | none — public images | session cookie + role check |
| Audit logging on read | none | every download + every denial → AuditLogs |
| Intended contents | logos, hero images, product photos, blog covers | invoice PDFs, letterhead, customer documents |

### Role naming

The original spec called for a `crm_manager` role; this codebase doesn't have
one. The closest equivalents already exist:

- `super_admin` + `sales` — these roles already see Customers + Invoices via
  `canReadLeads` / `canEditLeads`

So `canAccessSecureFiles` resolves to `super_admin + sales`. Granting them
download rights on the underlying PDFs changes nothing about who sees what.
If a future `crm_manager` role is added, update `access/index.ts:canAccessSecureFiles`.

### The custom file-serving route

`app/(payload)/api/secure-media/file/[filename]/route.ts` — wins over the
Payload catch-all because Next.js routes literal segments before
`[...slug]`. Defense in depth in this order:

1. **Filename whitelist regex** `/^[A-Za-z0-9._-]+$/` — rejects path
   traversal (`..`, `/`, encoded variants) before any I/O.
2. **Payload session auth** via `payload.auth({ headers })`. Returns 401 if
   absent.
3. **Role check** against `super_admin + sales`. Returns 403 otherwise.
4. **Existence check** — the file must be tracked in the SecureMedia
   collection. Orphaned files on disk are not served.
5. **Path containment** — `path.resolve` must stay within
   `private-uploads/secure/`. Belt + braces over the regex.
6. **Audit log** — every download AND every denial writes to AuditLogs
   (eventType `secure_file_access` / `access_denied`) with user, role,
   IP, UA, filename, requestPath.
7. **Response hardening**:
   - `Cache-Control: private, no-store, no-cache, must-revalidate, max-age=0`
   - `Pragma: no-cache` / `Expires: 0`
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: no-referrer`

### Migration

`pnpm migrate:secure-files` — one-time, idempotent. Moves:

- Every `Invoice.pdf` (Media) → `Invoice.pdfFile` (SecureMedia) + clears the legacy field
- Every Media doc whose alt starts with `Invoice ` (orphaned PDFs)
- `InvoiceSettings.letterhead` → `letterheadSecure`
- `InvoiceSettings.signature` → `signatureSecure`

After migration, the legacy `pdf` / `letterhead` / `signature` fields are
left in the schema but marked read-only with a deprecation note in the admin
UI, so admins know not to set them. A future PR will drop them entirely once
all environments have been migrated and verified.

### Verification matrix (manual)

Tested after deploy via the same matrix:

| Role | List `/api/secure-media` | Download `/api/secure-media/file/X.pdf` |
|---|---|---|
| super_admin (logged in) | 200 | 200 + audit row |
| sales (logged in) | 200 | 200 + audit row |
| product_manager | 403 | 403 + audit row |
| content_editor | 403 | 403 + audit row |
| logged out | 401 | 401 + audit row (anon) |
| logged out, path traversal `../../etc/passwd` | 401 / 400 | 400 (regex reject) + audit row |

## 6.6. Endpoint access matrix

Surveyed all Payload collection + global REST endpoints. Anything not listed
returns 401 to unauthenticated requests.

| Endpoint | Read access | Notes |
|---|---|---|
| `/api/customers` | super_admin + sales | PII (PAN, GSTIN, billing addr) |
| `/api/invoices` | super_admin + sales | Customer + amount PII |
| `/api/secure-media` | super_admin + sales | Invoice PDFs, letterhead, customer docs |
| `/api/secure-media/file/[f]` | super_admin + sales (+ audit log) | Custom route — see §6.5 |
| `/api/users` | super_admin | |
| `/api/audit-logs` | super_admin | |
| `/api/leads` | super_admin + sales | Public form posts to `/api/lead-submit` (rate-limited, captcha) |
| `/api/globals/email-settings` | super_admin | SMTP creds |
| `/api/globals/invoice-settings` | super_admin + sales | Bank a/c, firm GSTIN/PAN — **previously was public, fixed in Phase 25** |
| `/api/media` | public | Logos, hero images, product photos — admin warned NOT to upload PII |
| `/api/globals/{brand, theme, header, footer, seo-defaults, compliance, legal-blocks, site-settings}` | public | Frontend rendering |
| `/api/{bonds, mutual-funds, other-products, issuers, amcs, tags, badges, team, faqs, menus, banners}` | public | Frontend rendering |
| `/api/pages`, `/api/insights` | public for `published`, auth for others | Drafts kept private |

### Known trade-off
`Leads` collection's CREATE access is `() => true` (public) so the marketing
form can post unauthenticated. The validated, rate-limited entry point is
`POST /api/lead-submit`. The bare `POST /api/leads` Payload endpoint is also
public-create and unrated, but downstream beforeChange + afterChange hooks
still validate and normalise; the worst case is junk records in the admin
queue, not data leak. Tracked for a future PR.

## 7. SQL injection / XSS audit

| Vector | Result |
|---|---|
| Raw SQL outside Payload's ORM | grep clean — no `.query(`, `knex`, `raw(` calls in `lib/` or `app/` |
| `dangerouslySetInnerHTML` | grep clean — `RichTextRenderer` walks Lexical JSON node-by-node and emits React elements; no string concat into HTML |
| User input validation | All public POST routes go through Zod schema parse before DB write (`/api/lead-submit`); GET token routes verify HMAC signature (`/api/unsubscribe`) |

## 8. Dependency audit (snapshot at Phase 11 close)

`pnpm audit` reports **0 vulnerabilities** after applying transitive-dep
overrides in `pnpm-workspace.yaml`:

| Override | Reason | Patches |
|---|---|---|
| `undici@<7.28.0` → `^7.28.0` | Payload → drizzle / graphql → undici. 3× high (TLS bypass via SOCKS5, WebSocket DoS, cross-origin via SOCKS5 pool) + 1× moderate + 2× low | All `undici` advisories |
| `dompurify@<3.4.11` → `^3.4.11` | Payload UI → Monaco editor → dompurify. ~10 moderate / low advisories (XSS, prototype pollution, sanitization bypass) | All `dompurify` advisories |
| `esbuild@<0.24.3` → `^0.25.0` | drizzle-kit → esbuild-kit → esbuild. Dev-server request smuggling | The esbuild advisory |
| `postcss@<8.5.10` → `^8.5.10` | Next → postcss. XSS via unescaped `</style>` in stringified output | The postcss advisory |

**Maintenance rule**: after every Payload or Next major bump, re-run
`pnpm audit` AND prune overrides that are no longer needed. Overrides
*shadow* upstream patches, so a fresh advisory landing inside the same
version range we pinned could go unnoticed. The version constraint
syntax used (`name@<x.y.z`) means the override only applies to versions
strictly below the patched line; once upstream catches up, the override
silently does nothing.

See `pnpm-workspace.yaml` for the live override list.

## 9. Audit logging

All sensitive operations (logins, doc create/update/delete) are recorded
to the `audit-logs` collection. Super_admin only can read or delete.
Retention is **not auto-purged** — Saaransh runs cleanup manually if
needed (see endpoint at `/api/admin/audit-logs/cleanup`, gated to
super_admin). Logs include: timestamp, event type, user email + role (captured
at action time, survives user deletion), target collection + id +
display string, IP, user agent, changed-field keys (no values stored,
for privacy).

## 10. Incident response checklist

If you suspect a breach:

1. **Rotate `PAYLOAD_SECRET` immediately** — invalidates all admin sessions.
2. **Reset the suspected user's password** via admin UI or DB direct update.
3. **Pull the audit log** filtered by suspect user / IP / time window:
   `/admin/collections/audit-logs?where[ipAddress][equals]=X`
4. **Snapshot RDS** before doing anything destructive — point-in-time recovery is 7 days by default.
5. **Notify** Saaransh (super admin) AND Aadi (developer) within 1 hour.
6. **Post-mortem** within 7 days — what failed, what was exfiltrated, what changes.

## 11. Known limitations (post-launch backlog)

- CSP allows `'unsafe-inline'` and `'unsafe-eval'` on scripts — fix with
  Next.js nonce mechanism (Phase 12).
- Rate limit is in-memory; deploy on >1 instance requires Redis backend.
- No failed-login audit event yet — Payload doesn't expose
  `afterLoginFailed` hook in v3; either monkey-patch the login route or
  rely on Payload's built-in lockout telemetry until the hook lands.
- Geolocation field in audit logs is unused (no ipinfo.io integration);
  populate when traffic justifies the cost.
- No automated audit-log retention cron; manual cleanup only.
