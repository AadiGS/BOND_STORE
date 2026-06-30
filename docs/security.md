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
