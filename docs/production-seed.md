# Production seed — what to run, what to skip

The `seed:*` npm scripts populate the database with demo/launch content. In
**development** you run them freely. In **production**, you run a subset
once, after the database is provisioned and before the site goes live.

## Which seeds to run on production launch

Run in this order:

| Step | Script | Why |
|---|---|---|
| 1 | `pnpm seed` | Creates the super-admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. **Required** — without this, no one can log in. |
| 2 | `pnpm seed:pages` | Creates the home / about / why-bonds / contact / legal pages. Saaransh edits the body content from admin after launch. |
| 3 | `pnpm seed:bonds` | Optional. Seeds 6 example bonds + their issuers so the catalog isn't empty for the first visitor. Replace with real bonds via admin once you have the listings ready. |
| 4 | `pnpm seed:mfs` | Optional. Seeds 6 MFs + AMCs. Replace with real schemes. |
| 5 | `pnpm seed:other-products` | Optional. 4 sample products (NPS, 54EC, SGB, FD-as-product). Keep or replace. |
| 6 | `pnpm seed:insights` | Optional but recommended. 6 ~700-word insights for SEO and credibility on day one. Cite the standard bond disclaimer block from the Legal Blocks global. |
| 7 | `pnpm seed:banners` | Optional. Two sample announcement banners. Edit copy via admin before enabling. |

## Which seeds to NEVER run on production

| Script | Why |
|---|---|
| `pnpm seed:users` | Creates the three test users (`editor@satyakii.local`, `pm@satyakii.local`, `sales@satyakii.local`) with predictable dev passwords. **Hard rule** — running this on prod creates exploitable accounts. If you accidentally ran it, immediately log into admin as super-admin and delete all three users. |
| `pnpm seed:leads` | Creates fake lead records for CRM-flow demos. Pollutes the real CRM. |
| `pnpm seed:all` | Runs everything including the two above. Use only in dev. |

## First-time launch — recommended order of operations

1. **Database provisioned** (RDS or self-hosted Postgres; see [`deployment.md`](deployment.md)).
2. **Env vars set** on the deploy target — `DATABASE_URL`, `PAYLOAD_SECRET`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and the others listed in `.env.example`.
3. **First deploy** — Payload runs its schema push on boot. Watch the deploy logs for errors.
4. **Run `pnpm seed`** against the production DB (locally with prod `DATABASE_URL` exported, or via a one-off task on the deploy platform). This creates the super-admin.
5. **Log in** as the super-admin and immediately rotate the password to something not in any seed file.
6. **Run `pnpm seed:pages`** so legal pages exist. The site footer links to them — those links will 404 until they do.
7. **Configure the globals** from admin:
   - **Compliance** — fill in all registration numbers, AP codes, grievance officer. These flow to the footer and product cards automatically.
   - **Brand** — logo, brand colors.
   - **Theme** — primary/accent palette, fonts.
   - **Email Settings** — SMTP credentials for outbound lead notifications.
   - **Site Settings** — feature flags. Disable MF/OtherProducts/Pre-IPO listings until you have real content.
   - **Legal Blocks** — standard disclaimers, cookie banner text, consent labels.
   - **Header / Footer** — navigation structure.
   - **SEO Defaults** — site title template, default description, OG image.
8. **Decide on optional seeds**:
   - If you have real bonds ready, skip `seed:bonds` and add them via admin.
   - If you don't, run `seed:bonds` for placeholder content and **mark every seeded bond as `status: draft`** from admin before launch so visitors don't see placeholder data presented as live offerings.
   - Same logic for `seed:mfs` and `seed:other-products`.
   - `seed:insights` is safer to run as-is — the copy is generic investor education and doesn't claim specific live pricing.
9. **Smoke test** the production URL per the checklist in [`deployment.md`](deployment.md).
10. **Cut DNS** over to the deploy target.

## How Saaransh adds a real bond from admin

(Detailed in [`admin-guide.md`](admin-guide.md) §2. Brief summary here for context.)

1. Make sure the **Issuer** exists under Catalog → Issuers. If not, create one with name, type (NBFC/PSU/Bank/HFC), credit rating default.
2. Open Catalog → Bonds → Create New.
3. Required fields: ISIN, displayName, slug (auto), issuer (relationship), listing (NSE/BSE/Both — **never Unlisted**, the validator rejects it), security type, payout structure & frequency, coupon rate & basis, face value, current price per bond, settlement / issue / first-coupon / maturity dates, credit rating + agency.
4. The YTM, current yield, and accrued interest are auto-computed on save via the beforeValidate hook — don't enter them manually.
5. Set status to `active` when ready to publish; `draft` to hide from the public catalog while editing.
6. Optional: assign **Tags** (Featured, High Yield, etc.) and **Badges** (Closing Soon, New Issue) to drive listing-page placement.

## Tags & badges Saaransh should set up before launch

Create these via admin once. The seed scripts create a `featured` tag and a `closing-soon` badge as a sample; extend per your editorial calendar.

**Suggested tags** (Catalog → Tags):
- `featured` — drives homepage "Featured listings" row
- `high-yield` — for bonds with indicative YTM above 9%
- `aaa-rated` — quick filter for AAA bonds
- `monthly-payout` — for income-seeking investors

**Suggested badges** (Catalog → Badges):
- `closing-soon` (red) — issue closes within 7 days
- `new-issue` (green) — recently listed
- `popular` (amber) — heaviest enquiry volume

## Quick reset (dev only)

If you mess up a local dev DB and want a clean slate:

```bash
# Drop and recreate the database (Postgres example)
psql -U postgres -c "DROP DATABASE bond_store;"
psql -U postgres -c "CREATE DATABASE bond_store;"

# Re-run dev so Payload re-pushes schema
pnpm dev

# In another terminal, seed
pnpm seed:all
```

**Never do this against production.** There is no undo.
