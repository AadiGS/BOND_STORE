# Satyakii Finadvisors Bond Info Site

Bond catalog and lead-generation website for Satyakii Finadvisors LLP, an
Authorised Person of SMC Global and Prudent Corporate. Listed bonds, mutual
funds, and other financial products. No transactions on site, no user login,
info + enquiry only.

## Tech stack

- **Next.js 15** — App Router, React Server Components, TypeScript
- **Payload CMS 3** — mounted at `/admin` in the same app
- **PostgreSQL 16** — RDS in production, local Postgres in dev
- **Tailwind CSS v4** + shadcn-style components + Lucide icons
- **Resend / Nodemailer** — outbound email via SMTP
- **Cloudflare Turnstile** — invisible captcha on the lead form
- **Pino** for structured logging
- **Vitest** for unit tests
- **pnpm** as the package manager

## Prerequisites

- Node.js ≥ 20.9
- pnpm 9 or later
- PostgreSQL 15+

## Local setup

```bash
git clone <repo-url>
cd BOND_STORE
pnpm install
cp .env.example .env
```

Edit `.env`. At minimum set:

| Var | Notes |
|---|---|
| `DATABASE_URL` | e.g. `postgresql://bond_app:pass@localhost:5432/bond_store` |
| `PAYLOAD_SECRET` | any 32+ char random string — `openssl rand -hex 32` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | optional; defaults to `admin@satyakii.local` / `ChangeMe123!` |

Create the local database:

```bash
createdb bond_store
```

Start dev — Payload pushes schema on first boot:

```bash
pnpm dev
```

In another terminal, seed the super-admin and (optionally) the demo content:

```bash
pnpm seed             # super-admin only
pnpm seed:all         # super-admin + 3 test users + bonds + MFs + pages + insights + leads
```

Open the public site at <http://localhost:3000> and the admin at <http://localhost:3000/admin>.

## Admin

Payload admin is at `/admin`. Four roles:

- **Super Admin** — everything
- **Content Editor** — Pages, Insights, Banners, FAQs, Tags, Badges, Media, Menus, Team
- **Product Manager** — Bonds, MFs, Other Products, Issuers, AMCs
- **Sales** — Leads only

The seed script creates a Super Admin. `pnpm seed:users` creates one user per non-super role for dev testing — **do not run this in production**.

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Next.js dev server (pre-runs `payload generate:importmap`) |
| `pnpm build` | Production build |
| `pnpm start` | Start the production server |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | `next lint` |
| `pnpm test` | Vitest run |
| `pnpm test:watch` | Vitest watch mode |
| `pnpm seed` | Create the super-admin |
| `pnpm seed:users` | Create three test users (dev only) |
| `pnpm seed:bonds` / `seed:mfs` / `seed:other-products` / `seed:pages` / `seed:banners` / `seed:insights` / `seed:leads` | Targeted content seeds |
| `pnpm seed:all` | All of the above (dev only — uses test credentials) |
| `pnpm generate:types` | Regenerate `payload-types.ts` after schema changes |
| `pnpm generate:importmap` | Regenerate Payload admin's import map |

## Project structure

```
/app                  Next.js public site + API routes
/app/(payload)        Payload admin mount + admin-only APIs
/payload.config.ts    Single Payload config
/collections          One file per collection (Bonds, MFs, Leads, Users, AuditLogs, …)
/globals              One file per global (Compliance, Brand, Theme, Email Settings, …)
/blocks               Page-builder block configs
/components           Shared React components (frontend + admin)
/lib                  Pure utilities (bond math, fd-vs-bond, audit, rate-limit, …)
/access               RBAC functions
/emails               React Email templates
/public               Static assets
/scripts              Seed scripts + maintenance utilities
/docs                 Handoff docs (admin guide, deployment, security, a11y, seed)
```

## Hard rules (enforced in code AND copy)

These are non-negotiable. Search for them in CLAUDE.md before changing anything:

1. No "100% Secured" / "guaranteed" / "risk-free" language anywhere — copy, seed data, comments, structured data.
2. No "Buy Now" CTAs. Only "Enquire Now" or equivalent non-transactional language.
3. Every bond/MF price field renders with the `IndicativeValue` component (marker pill or inline). Comparison-table `%` cells run through the `enforceIndicative` safety net.
4. All registration numbers come from the `compliance` global. Never hardcode.
5. The Bonds collection validator rejects `listing = "Unlisted"`. NSE / BSE / Both only.
6. Lead consent is **three separate unbundled checkboxes** (contact / marketing / WhatsApp). Never pre-ticked, never bundled.
7. Env vars for all secrets. `.env*` is gitignored except `.env.example`.
8. `pnpm typecheck && pnpm lint && pnpm build` (plus `pnpm test` when test files change) before declaring any phase done.

## Documentation

- **[docs/admin-guide.md](docs/admin-guide.md)** — day-one playbook for Saaransh
- **[docs/deployment.md](docs/deployment.md)** — production deploy runbook (env vars, RDS, DNS, SSL, SMTP, Turnstile, smoke tests)
- **[docs/security.md](docs/security.md)** — Tier A security inventory, rotation procedures, incident response
- **[docs/production-seed.md](docs/production-seed.md)** — which seeds to run in production and in what order
- **[docs/accessibility-checklist.md](docs/accessibility-checklist.md)** — what's verified, what needs human passes
- **[docs/loom-video-scripts.md](docs/loom-video-scripts.md)** — three onboarding video outlines

## Phase summary

Built across 11 phases. Phase 11 (security + audit + SEO + a11y + handoff) is the final phase before launch.

Maintenance contact: **Aadi Somaiya** — somaiya.aadi@gmail.com
