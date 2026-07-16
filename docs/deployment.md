# Production deployment runbook

Step-by-step for a first-time production deploy. Assumes the deploy target
is Vercel (preferred) or a self-managed Node host. RDS Postgres in either
case. Adapt names where obvious.

---

## 1. Environment variables checklist

Set every variable below on the deploy target before the first deploy.
Anything marked **required** breaks boot if missing.

### Required

| Var | Example | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://bond_app:••••@rds-host:5432/bond_store?sslmode=require` | Use `sslmode=require` against RDS |
| `PAYLOAD_SECRET` | 64-char hex string | Generate: `openssl rand -hex 32`. Rotating invalidates all admin sessions. |
| `NEXT_PUBLIC_SITE_URL` | `https://satyakiifinadvisors.com` | No trailing slash. Used for absolute URLs in sitemap, share links, JSON-LD, canonical tags. |
| `SEED_ADMIN_EMAIL` | `saaransh@satyakii.com` | Used by `pnpm seed` to create the first super-admin. After first seed, this var is no longer read. |
| `SEED_ADMIN_PASSWORD` | strong password | Same. **Rotate the seeded password immediately after first login.** |

### Required for outbound email (set via admin too)

SMTP credentials live in the Email Settings global, but bootstrapping
the first super-admin password reset needs them in env too. Once SMTP is
configured in admin, the env vars are no longer the primary source.

| Var | Example |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `noreply@satyakiifinadvisors.com` |
| `SMTP_PASSWORD` | Gmail app password (not the account password) |
| `SMTP_FROM` | `Satyakii Finadvisors <noreply@satyakiifinadvisors.com>` |

### Required if using Cloudflare Turnstile (spam protection)

| Var | Notes |
|---|---|
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public site key from Cloudflare dashboard |
| `TURNSTILE_SECRET_KEY` | Server-side secret, never exposed to client |

If Turnstile env vars are missing, the lead form skips captcha verification (dev mode). **Production must have both set** or bots will spam the lead pipeline.

### Optional

| Var | Notes |
|---|---|
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | Google Analytics 4 measurement ID (format `G-XXXXXXX`). If unset, GA4 loader is no-op. Client-side only — baked into the bundle at build time, so a redeploy is required after changing it. |
| `LOG_LEVEL` | `info` / `warn` / `error` / `debug`. Default `info`. |
| `UNSUBSCRIBE_TOKEN_SECRET` | HMAC secret for unsubscribe link signing. Defaults to `PAYLOAD_SECRET` if unset. |

### What NOT to set in production

- `SEED_CONTENT_EDITOR_EMAIL`, `SEED_PRODUCT_MANAGER_EMAIL`, `SEED_SALES_EMAIL` and their password companions — these are dev-only credentials for `pnpm seed:users`. **Never run `seed:users` in prod.**

---

## 2. AWS RDS Postgres setup

If using AWS RDS (recommended over self-hosted for ease of backups + patching).

### Instance configuration
- Engine: PostgreSQL 16.x
- Instance class: `db.t4g.small` is fine for launch (1.5 GiB RAM, 2 vCPU). Bump to `db.t4g.medium` if traffic grows past ~10k visitors/day.
- Storage: 20 GiB gp3 SSD. Storage auto-scaling enabled, max 100 GiB.
- **Encryption at rest: enabled** (uses KMS default key).
- Multi-AZ: enable for production (failover protection). Doubles cost but cuts downtime.
- Backup retention: 7 days minimum. Set the daily backup window to a low-traffic hour (03:00 IST).
- Point-in-time recovery: enabled (comes free with backups).
- Deletion protection: enabled. Prevents accidental DB drops.

### Security group
- Inbound: allow port 5432 ONLY from the deploy target's CIDR (Vercel's outbound IPs, or your ECS / EC2 subnets). Never expose 5432 to the public internet.
- Outbound: default (all traffic) — RDS doesn't initiate outbound.

### Database + user
After the RDS instance is ready, connect as the master user and create the app database + role:

```sql
CREATE DATABASE bond_store;
CREATE ROLE bond_app WITH LOGIN PASSWORD 'use-a-strong-password-here';
GRANT ALL PRIVILEGES ON DATABASE bond_store TO bond_app;
\c bond_store
GRANT ALL ON SCHEMA public TO bond_app;
```

The app's `DATABASE_URL` uses `bond_app`, not the master user. Master user stays for break-glass access only.

---

## 3. DNS records for satyakiifinadvisors.com

Assumes Vercel hosting. Adapt if using AWS / Cloudflare directly.

| Type | Name | Value | TTL |
|---|---|---|---|
| A | `@` (apex) | `76.76.21.21` (Vercel) | 300 |
| CNAME | `www` | `cname.vercel-dns.com` | 300 |
| MX | `@` | `1 ASPMX.L.GOOGLE.COM` (or your mail provider) | 3600 |
| MX | `@` | `5 ALT1.ASPMX.L.GOOGLE.COM` | 3600 |
| TXT | `@` | `v=spf1 include:_spf.google.com ~all` | 3600 |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; rua=mailto:postmaster@satyakiifinadvisors.com` | 3600 |
| TXT | (Google-issued selector)`._domainkey` | Google-issued DKIM key | 3600 |

After DNS propagates, add the domain in Vercel project settings → Domains. Vercel auto-provisions the SSL cert via Let's Encrypt.

---

## 4. SSL certificate

- **Vercel**: automatic via Let's Encrypt. Just add the domain in project settings.
- **AWS direct**: use ACM (Certificate Manager) in the same region as your ALB. Free for AWS-issued certs. Attach to the ALB / CloudFront distribution.
- **Renewal**: both options auto-renew. Don't trust this blindly — monitor cert expiry via UptimeRobot or a similar service.

---

## 5. SMTP setup

Saaransh fills the production SMTP credentials via admin (Globals → Email Settings) after the first deploy.

**Prerequisites Saaransh needs ready before that step**:
- A dedicated mailbox (recommended: `noreply@satyakiifinadvisors.com` via Google Workspace).
- A Gmail App Password — generate at `https://myaccount.google.com/apppasswords`. **Do NOT use the regular Gmail password.**
- (If using a different provider) SMTP host + port + username + password from the provider.

Test the SMTP config via the "Send test email" button in Email Settings (planned for Phase 12; for now, trigger a real password reset to verify).

---

## 6. Cloudflare Turnstile keys for production

1. Sign up at https://www.cloudflare.com/products/turnstile/.
2. Add `satyakiifinadvisors.com` as a site.
3. Choose widget mode: **Managed**. Picks the right challenge intensity automatically.
4. Copy the **Site Key** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in env.
5. Copy the **Secret Key** → `TURNSTILE_SECRET_KEY` in env.
6. Redeploy.

If you change keys later, redeploy is required for the public site key to propagate (it's baked into the client bundle).

---

## 7. First-time content seed order

After the first deploy succeeds and DNS resolves:

1. From local machine with prod `DATABASE_URL` exported:
   ```bash
   pnpm seed         # creates super-admin
   pnpm seed:pages   # creates legal pages + homepage placeholder
   ```
2. Log in as super-admin at `https://satyakiifinadvisors.com/admin`.
3. **Immediately rotate the super-admin password** to something not in any seed file.
4. Configure globals (Compliance, Brand, Theme, Email Settings, Site Settings, Legal Blocks, Header, Footer, SEO Defaults).
5. Optional content seeds — see [`production-seed.md`](production-seed.md):
   - `pnpm seed:bonds` for placeholder catalog (mark as `draft` after seeding).
   - `pnpm seed:mfs`, `pnpm seed:other-products` similarly.
   - `pnpm seed:insights` for day-one blog content (these are generic enough to publish as-is).
6. **Never run** `pnpm seed:users` or `pnpm seed:leads` in production.

---

## 8. Smoke test checklist for the production URL

Walk through this after every production deploy.

### Anonymous (no login)
- [ ] `https://satyakiifinadvisors.com/` loads with hero + featured row + insights + CTA banner
- [ ] `/bonds` listing renders; clicking a bond opens detail with indicative YTM + IndicativeValue pill visible
- [ ] `/mutual-funds` listing renders (or marketing fallback if MF flag is off)
- [ ] `/insights` listing renders; click into an article — ToC sidebar appears on desktop, share buttons work
- [ ] `/enquire` form loads; submit a test lead with marker text like "smoke test", check it lands in `/admin/collections/leads`
- [ ] `/sitemap.xml` returns valid XML
- [ ] `/robots.txt` returns expected content with sitemap URL
- [ ] Legal pages: `/privacy-policy`, `/terms`, `/disclaimers`, `/cookie-policy`, `/grievance-redressal` all render with content from globals
- [ ] HTTPS lock icon visible in the address bar
- [ ] No console errors in browser devtools

### Logged-in admin
- [ ] Log in as super-admin — sidebar shows all sections
- [ ] Open a bond, edit a field, save — auto-computed YTM refreshes
- [ ] Audit Logs collection shows the edit you just made
- [ ] Globals → Compliance update reflects on the public footer within a minute
- [ ] Log out, attempt 5 wrong passwords — account locks for 15 minutes

### Email
- [ ] Trigger a password reset on a test admin account — email arrives within 1 minute
- [ ] Submit a test lead — confirmation email to the lead address + notification to lead owner

### Performance (Lighthouse, run from a fresh window)
- [ ] Performance score ≥ 80 on `/` and on a bond detail
- [ ] Accessibility score ≥ 90 on the same pages
- [ ] SEO score ≥ 95

If any item fails, fix before announcing the launch. Don't soft-launch broken — Google indexes broken pages fast and they're hard to displace.

---

## 9. Post-launch monitoring

Set up these alerts on day one:

- **Uptime**: UptimeRobot (free) pinging `/` every 5 minutes. Alert via email to Aadi + Saaransh.
- **Lead form alerts**: every new lead already triggers a notification email. Monitor that mailbox.
- **Audit log scan**: weekly, super-admin reviews login events for unfamiliar IPs.
- **`pnpm audit`**: monthly, run from local and confirm zero vulnerabilities. If any appear, see `security.md` §8 for the overrides pattern.

Plan a Phase 12 budget for: nonced CSP, dynamic OG image generation, Redis-backed rate limiting, automated a11y testing in CI, NAV / price auto-refresh feeds.

---

## 10. On-demand revalidation (Phase 14)

The public site uses Next.js static generation. Admin saves invalidate the affected static paths through a Payload hook → `/api/revalidate` round-trip. There is **no time-based ISR** — pages stay fully static between admin saves.

### Required production environment

| Variable | Notes |
|---|---|
| `REVALIDATION_SECRET` | 64-char hex. Generate fresh per environment with `openssl rand -hex 32`. Must match between Payload (hook caller) and `/api/revalidate` (handler). |
| `NEXT_PUBLIC_SITE_URL` | Must be the actual production URL (e.g. `https://satyakiifinadvisors.com`), reachable from the Node process running Payload. The revalidation HTTP call is `POST ${NEXT_PUBLIC_SITE_URL}/api/revalidate` — if this URL is wrong, the call lands somewhere else or fails. |

Both must be set. If `REVALIDATION_SECRET` is missing, the endpoint returns HTTP 503 and the hook logs a warning. Admin saves still complete successfully; the public site just won't reflect the change until the next deploy or a manual rebuild. **Fail-loud, fail-safe** — no silent corruption.

### Fail modes

| Symptom | Likely cause | Fix |
|---|---|---|
| Admin save succeeds but `/bonds/[slug]` shows old content after refresh | `REVALIDATION_SECRET` missing in prod env | Set the env var, redeploy |
| Server logs show `revalidate POST returned non-OK status: 401` | Secret mismatch between Payload env and revalidate endpoint env | Confirm both processes read the same env value |
| Server logs show `revalidate POST threw: ECONNREFUSED` | `NEXT_PUBLIC_SITE_URL` points to an unreachable host | Set to the real production URL; if behind a load balancer, ensure the LB accepts traffic from the Payload process |
| All admin saves trigger revalidate but pages still stale | Build is hitting a CDN that ignores the Next.js revalidation signal | Add appropriate cache headers / surrogate-key purging at the CDN layer |

### Monitoring (recommended)

Set up an alert on the `/api/revalidate` endpoint:

- **Vercel**: enable Speed Insights + Functions logs; filter on `revalidate POST returned non-OK` warnings
- **Self-hosted**: tail Pino logs for the strings `revalidation completed` (success) and `revalidate POST` (warnings). Alert on a sustained absence of the success line.
- Spot-check the `audit-logs` collection: every admin save should produce two entries — the standard create/update/delete entry AND a `revalidate` entry with the affected paths in `metadata`. If the second entry stops appearing, the hook is silently failing.

### What invalidates what

| Save | Paths revalidated |
|---|---|
| Bond create/update | `/bonds/<slug>` + `/bonds` + `/` |
| Bond delete | `/bonds` + `/` |
| Mutual Fund create/update | `/mutual-funds/<slug>` + `/mutual-funds` + `/` |
| Other Product create/update | `/products/<slug>` + `/products` + `/` |
| Insight create/update | `/insights/<slug>` + `/insights` + `/` |
| Page create/update | `/<slug>` (or `/` if slug is `home`) + `/` |
| Issuer / AMC change | broad `/bonds` or `/mutual-funds` + `/` (cascades to all docs) |
| Banner / FAQ / Tag / Badge / Media / Menu / Team change | root layout (`revalidatePath('/', 'layout')`) — cascades to every page |
| Any Global save (Brand, Header, Footer, Compliance, LegalBlocks, Site Settings, Theme, Email Settings) | root layout — cascades to every page |

### Rate limit

The `/api/revalidate` endpoint allows **100 hits / minute / IP** via the shared in-memory limiter (`lib/rate-limit.ts`). A burst admin action that touches a dozen documents fans out into 12 revalidation calls — well inside the budget. Per-process counter means the limit resets per Node instance restart; for a multi-instance prod deploy, swap to Redis (same caveat as the existing rate limiter).

---

## 11. Daily bond price refresh

Bond prices are derived from each bond's **Target YTM** (the single source of
truth) by the shared Pricing Engine. A scheduled job recomputes every active
bond's `pricePerBond` (and time-based fields), revalidates the affected pages,
and emails the admin an informational summary. There is **no approval step** —
prices go live automatically; to override, edit the bond's Target YTM in admin.

### Schedule — admin-controlled (in-app scheduler)

The schedule is set from the admin panel: **Globals → Price Refresh**.

| Field | Meaning |
|---|---|
| **Enabled** | Master on/off for the daily run. "Run Now" still works when off. |
| **Run time (IST)** | `HH:MM`, 24-hour, Asia/Kolkata. Default `15:30` (just after market close). |
| **Days** | Weekdays (Mon–Fri) or Every day. Holidays are not excluded — a run on a non-trading day just recomputes the same indicative prices. |
| **Run Now** | Runs the refresh immediately (pricing for the next trading day). |
| **Last run at / Last result** | Read-only stamps from the most recent run. |

An in-app scheduler inside the Node process (started from Payload `onInit`,
`lib/price-refresh-scheduler.ts`) reads this global and fires at the configured
IST time. Changing the global reschedules it immediately — **no SSH, no cron, no
redeploy**. IST is a fixed UTC+5:30 offset (India has no DST), so the fire time
is computed exactly without a cron library.

> Single-instance assumption: one `next start` / pm2 fork process = one
> scheduler. If prod is ever scaled to multiple instances, gate the scheduler
> behind a leader election or revert to the external trigger below.

### Required production environment

| Variable | Notes |
|---|---|
| `CRON_SECRET` | 64-char hex (`openssl rand -hex 32`). Auth for the optional external endpoint and the scripted Run-Now bearer. The in-app scheduler does not need it. |

Also set **Email Settings → Owner Notification Email** in admin — the summary
email is sent there. If empty, the run still updates prices; it just skips the
email. SMTP must be configured in Email Settings for mail to actually send (§5).

### Triggers (all call the same shared runner)

- **Scheduler** — the in-app timer, at the configured IST time.
- **Run Now** — `POST /api/admin/price-refresh/run`, authorised by an admin
  session (the button) or `Authorization: Bearer $CRON_SECRET`.
- **External** — `POST /api/cron/price-refresh` with `Authorization: Bearer
  $CRON_SECRET`. Kept as an optional manual/external trigger; the OS crontab is
  no longer used (retired at deploy).

Each run prices for the **next trading day** (valuation date = tomorrow, T+2).

### What the job writes

- **Price moved** → `pricePerBond` + `priceAsOf` + `currentYieldComputed` + the
  time-based fields (accrued interest, next-coupon date, coupon countdown).
- **Price unchanged but a time-based field moved** → only the time-based fields
  (keeps accrued interest / countdowns current without a needless price write).
- **Nothing changed** → no write, no revalidation.

Bonds without a Target YTM (or otherwise un-priceable) are skipped and listed
in the email with the reason.

### Schema note

The bond pricing fields (`targetYtm`, `recordDateOffsetDays`, the
`couponRateSchedule` rows, etc.) sync the same way as the rest of the schema —
this project uses drizzle `push`, not Payload migrations (the `migrations/`
folder is an empty stub). If/when the team adopts a formal migration workflow,
these fields are captured by it like any other collection; there is no
bond-specific migration to run.

