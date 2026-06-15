\# Satyakii Finadvisors Bond Info Site



\## What this is

Bond catalog + lead-gen website for Satyakii Finadvisors LLP, an Authorised Person of SMC Global and Prudent Corporate. Listed bonds, mutual funds, and other financial products. No transactions on site, no user login, info + enquiry only.



\## Stack (do not deviate without asking)

\- Next.js 15 (App Router, TypeScript, React Server Components)

\- Payload CMS 3 (mounted at /admin in same app)

\- PostgreSQL (local dev; AWS RDS in prod, read DATABASE\_URL from env)

\- Tailwind CSS v4

\- shadcn/ui components

\- Lucide icons

\- Resend for email

\- Cloudflare Turnstile for spam protection

\- Pino for logging

\- Vitest for tests

\- pnpm as package manager



\## Hard rules

1\. No "100% Secured" or similar absolute-safety language anywhere in code, copy, seed data, or comments.

2\. No "Buy now" CTAs. Only "Enquire Now."

3\. Every bond/MF price field must render with an "indicative" marker.

4\. All registration numbers come from the `compliance` global, never hardcoded.

5\. The Bonds collection must reject `listing = "Unlisted"`. Listed (NSE/BSE/Both) only.

6\. Lead consent must be 3 separate unbundled checkboxes (contact / marketing / whatsapp), never pre-ticked, never bundled.

7\. Use environment variables for ALL secrets. Never commit `.env\*` files except `.env.example`.

8\. Always run typecheck and lint before declaring a phase done.



\## Folder structure

/app                  Next.js public site routes

/app/(payload)        Payload admin mount point

/payload.config.ts    Single Payload config

/collections          One file per collection

/globals              One file per global

/blocks               One file per page-builder block

/components           Shared React components (ui/ subfolder for shadcn)

/lib                  utilities (db, email, validators)

/access               RBAC functions

/emails               React Email templates

/public               Static assets

/scripts              Seed, migrations

/docs                 Handoff docs



\## Workflow

\- Branch: work directly on main (per user decision).

\- Commit messages: conventional commits (feat:, fix:, chore:, docs:).

\- After every phase: run `pnpm typecheck \&\& pnpm lint \&\& pnpm build`. All must pass.

\- Push after each phase completes.

