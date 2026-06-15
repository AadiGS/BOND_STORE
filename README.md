# Satyakii Finadvisors Bond Info Site

Bond catalog and lead-generation website for Satyakii Finadvisors LLP. Next.js 15 + Payload CMS 3 + PostgreSQL.

## Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL 15+

## Setup

```bash
git clone <repo-url>
cd BOND_STORE
pnpm install
cp .env.example .env
```

Fill in `.env`. At minimum:

- `DATABASE_URL` — e.g. `postgres://user:pass@localhost:5432/bond_store`
- `PAYLOAD_SECRET` — any long random string
- `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` — optional, defaults fall back to `admin@satyakii.local` / `ChangeMe123!`

Create the local database:

```bash
createdb bond_store
```

Seed the super admin user:

```bash
pnpm seed
```

Start the dev server:

```bash
pnpm dev
```

## Admin

Payload admin is mounted at `/admin`:

- URL: <http://localhost:3000/admin>
- Seeded credentials: whatever you set in `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, or the fallback `admin@satyakii.local` / `ChangeMe123!`. Change the password immediately after first login.

## Scripts

- `pnpm dev` — start the Next.js dev server
- `pnpm build` — production build
- `pnpm start` — start the production server
- `pnpm typecheck` — run `tsc --noEmit`
- `pnpm lint` — run `next lint`
- `pnpm seed` — create the seeded super admin user
