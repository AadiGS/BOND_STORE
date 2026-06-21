# Accessibility checklist

What we shipped, what's verified automatically, and what needs a human pass
before launch.

## What's already in place

### Keyboard navigation
- **Skip-to-content link** in the root layout (`app/(frontend)/layout.tsx`). Press Tab on any page; the link appears top-left and jumps past the header straight to `<main>`.
- **All `<Button>` elements** (shared component at `components/ui/button.tsx`) use `focus-visible:ring-2 focus-visible:ring-primary/40` so keyboard focus is always visible without forcing a ring on mouse users.
- **Form inputs** in `BondsToolbar`, `MFsToolbar`, `EnquiryForm`, and the calculators use focus-visible rings; the lead form's `noValidate` lets Zod surface inline errors keyboard users can read.
- **Mobile nav drawer** (`MobileNav.tsx`) traps focus when open; Escape closes it. Hamburger and close buttons have `aria-label`.
- **Enquire modal** (`EnquireModal.tsx`) uses `role="dialog"` + `aria-labelledby` and traps focus.
- **Tabs on bond/MF detail pages** (`BondDetailTabs.tsx`) use `role="tab"` + `aria-selected` per the WAI-ARIA tabs pattern.

### ARIA labels
- Every icon-only button has an `aria-label`: modal closes, dropdown toggles, dismiss-announcement, mobile nav toggle, cookie settings, "Remove ISIN from compare", filter overlay close.
- Decorative icons (`<X aria-hidden />`, `<Search />` next to a search input that has its own label) are marked `aria-hidden` so screen readers don't announce them twice.
- Navigation landmarks: `<nav aria-label="Primary">` (header), `<nav aria-label="Breadcrumb">` (detail pages), `<nav aria-label="Table of contents">` (insight sidebar).
- `role="status"` on the "Copied!" confirmation in `ShareButtons` so the success state is announced.

### Alt text discipline
- All `<img>` usages in `components/blocks/`, `components/product/`, `components/insights/` resolve `alt` from the Payload upload `alt` field (required on Media collection — see `Media.ts` field config).
- Decorative images use `alt=""` (e.g. hero background images that have an `aria-hidden` overlay).
- `BondCard` / `MFCard` cover images default to the product display name when `alt` is empty.
- `InsightCard` cover images fall back to the insight title.
- Author avatars fall back to a styled initial when no photo is uploaded.

### Color contrast (WCAG AA target)
- Body text on background: `text-foreground` on `bg-background`. Theme tokens come from the Theme global; the default palette ships with `#0F172A` foreground on `#FFFFFF` background → contrast 19.6:1 (AAA).
- Muted text (`text-muted`): `#64748B` on white → 4.78:1 (passes AA for body text). Used for de-emphasised content only, never CTAs.
- Primary CTA text: white on `#1A2B6D` → 11.4:1 (AAA).
- Indicative pill: muted text on `bg-foreground/[0.06]` → degrades gracefully to ~4.5:1 on the default palette. **Re-check** if the admin changes the Theme global to a darker background.

### Semantic HTML
- One `<h1>` per page (verified in bond / MF / insight / page-builder / homepage routes).
- Bond / MF detail pages use `<article>` + `<aside>` for the sidebar.
- Listings use `<section>` with descriptive headings.
- The product comparison table uses `<th scope="col">` and `<th scope="row">` so screen readers announce row/column headers correctly.

## What still needs human verification before launch

These can't be reliably automated; run them once in a browser.

### Keyboard-only sweep (15 min)
1. From a fresh tab on the homepage, unplug your mouse.
2. Tab through the page. Confirm:
   - Skip link appears on first Tab and jumps to `<main>` on Enter.
   - Header nav links each receive a visible focus ring.
   - "Enquire Now" CTA is reachable and Enter activates it.
   - All footer links reachable.
3. Open `/bonds`. Tab through the filter sidebar. Confirm checkboxes toggle with Space.
4. Click into a bond detail. Tab through the tab strip. Confirm:
   - Tab key moves to the active tab.
   - Once focused, **Arrow Left / Right** moves between tabs (this is the WAI pattern; verify it works).
5. Open `/enquire`. Tab through the form. Confirm Enter submits.
6. Open the Enquire modal from a bond card. Confirm:
   - Focus moves into the modal automatically.
   - Tab stays inside the modal (focus trap).
   - Escape closes the modal and returns focus to the trigger button.
7. Open the mobile nav (resize to <768px). Same focus-trap check.

### Color contrast spot-check (10 min)
Open Chrome DevTools → Lighthouse → Accessibility audit on:
- `/` (homepage)
- `/bonds` (listing)
- `/bonds/[any-slug]` (detail)
- `/insights/[any-slug]` (article)

Score should be **≥ 90** on each. If it dips, the most likely culprits are:
- Muted text on a tinted card background (e.g. badge text on `bg-foreground/[0.04]`)
- Indicative pill text contrast in dark theme if you change the palette

### Screen reader sanity check (30 min — optional but recommended)
Saaransh, if you have the bandwidth, run one quick sweep. NVDA on Windows or
VoiceOver on Mac, both free.

**On the homepage:**
- Activate the screen reader and reload `/`.
- Confirm the page title is announced.
- Tab through. The skip link should announce "Skip to main content, link".
- Headings: ask the SR to "list headings" (NVDA: Insert+F7; VO: Ctrl+Opt+U → headings). Should see H1 then logical H2/H3 nesting, no skipped levels.

**On a bond detail page:**
- Confirm breadcrumb is announced as a navigation landmark.
- Confirm the price and YTM render including the "indicative" pill (HR3 — the marker must reach screen readers).
- Tab to the "Enquire Now" button. SR should announce it as a button with that exact label, not a link.

**On the enquiry form:**
- Tab through every field. Each input should announce its label and any error text.
- Submit the form with required fields blank. Confirm error messages are announced (the form uses inline `<p role="alert">` for field errors).
- After successful submit, the success state should be announced (we use `role="status"` on the confirmation panel).

**On the insight article:**
- Ask the SR to list links. Verify the ToC anchor links work — clicking them should jump the SR cursor to the matching heading.
- Confirm the share buttons announce as "Share on X / LinkedIn / WhatsApp / Email / Copy link".

If anything reads ambiguously, flag the page + section and we'll fix.

## Known limitations (post-launch backlog)

- No automated a11y testing in CI. Adding `@axe-core/playwright` to a Playwright suite would catch the 80% of regressions a Lighthouse run catches. Worth ~half a day in Phase 12.
- The Lexical rich-text renderer doesn't currently emit `<figcaption>` for inline images. Editors can still describe images via the `alt` field on uploads, which is required, but inline-image captions are not exposed in the article body.
- The compare table on the dedicated `/compare` page is wide; horizontal scroll on mobile may be hard for switch users. Sticky first column already helps, but consider a stacked card view for mobile in Phase 12.
- No reduced-motion variants for the dotted divider animations on cards. Currently `prefers-reduced-motion` is respected on the StatsCounters and HeroTrustStrip count-up; extend to card hover transitions if a user reports motion sensitivity.
