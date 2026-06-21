# Loom video scripts

Three short walkthrough videos for Saaransh's onboarding. Scripts only —
Aadi records, edits, and shares the Loom links once production is live.

## Video 1 — "Tour of the admin panel" (~10 min)

**Audience**: Saaransh, first login.
**Goal**: comfort with the sidebar structure, understanding which role sees what, knowing where to find each setting.

**Recording setup**: Log in as super-admin in one tab. Have a separate browser profile / incognito with the test users (`editor@`, `pm@`, `sales@`) ready to demo role-based hiding.

### Outline

**0:00 — Intro (30 sec)**
- "Hi Saaransh, this is the admin panel walkthrough. By the end of 10 minutes you'll know where everything lives and which switches do what."
- Show the login screen, log in.

**0:30 — Dashboard + sidebar structure (1 min)**
- Point at the four groups: Content, Catalog, CRM, Admin.
- Note that what's visible depends on your role — show the super-admin view.

**1:30 — Quick demo: log in as a non-super-admin (2 min)**
- Open incognito, log in as `editor@satyakii.local`. Sidebar now shows only content collections.
- Log back in incognito as `sales@satyakii.local`. Sidebar shows only Leads.
- "This is by design — fewer surprises, smaller blast radius if a password leaks."

**3:30 — Catalog group (2 min)**
- Bonds → list view, default columns. Click into one to show the tabs (Overview / Coupon / Documents / SEO).
- Briefly mention auto-computed YTM. "Don't type YTM in. The system computes it from the inputs."
- Issuers, AMCs, MFs, Other Products — one-line each.

**5:30 — Content group (1.5 min)**
- Pages → open the home page, show the "Insert block" panel + layout list.
- Insights → list view; click into one to show the rich-text editor + ToC sidebar preview.

**7:00 — CRM (1 min)**
- Leads → list view. Highlight: source product, snapshot fields, consent records.
- "Don't edit the snapshot — that's a frozen point-in-time record."

**8:00 — Globals (1.5 min)**
- Compliance → the single source of truth for registration numbers.
- Email Settings → "Don't share these credentials. Use an app password, not your main password."
- Site Settings → feature flags. Show one flag-off → flag-on round trip.

**9:30 — Audit Logs (30 sec)**
- Quick scroll through. "Every login and every save is in here. If something looks wrong, this is the first place to check."

**10:00 — Wrap (10 sec)**
- "Next video walks you through adding a real bond from scratch."

---

## Video 2 — "Adding your first bond from scratch" (~8 min)

**Audience**: Saaransh or any future product manager.
**Goal**: end-to-end add of a single real bond, with the issuer step, the auto-compute, and publishing.

**Recording setup**: super-admin or product_manager. Have a real bond's details (ISIN, coupon, dates, rating) pre-noted so the typing is fast.

### Outline

**0:00 — Intro (30 sec)**
- "We'll add one bond from scratch. Two collections involved: Issuers, then Bonds. Total time about 5 minutes once you know where things are."

**0:30 — Check if the issuer exists (1 min)**
- Catalog → Issuers → search for the issuer name.
- If found: skip to step 2. If not: continue.

**1:30 — Create the issuer (1.5 min)**
- Create New under Issuers.
- Fill: name, short name, type (NBFC / PSU / Bank / HFC), sector, website, founded year, headquarters, default credit rating, isActive = true.
- Save. "This one-time setup means every bond from this issuer auto-fills the cached name."

**3:00 — Create the bond (3 min)**
- Catalog → Bonds → Create New.
- Field by field, narrate why each matters:
  - ISIN — unique identifier
  - Display name — what the public sees
  - Issuer → pick from dropdown
  - **Listing → NSE / BSE / Both. NEVER "Unlisted" — the validator blocks it. We only handle listed bonds.**
  - Security type, payout, coupon details, face value, current price
  - Dates: settlement (T+2 default), issue, first coupon, maturity
  - Credit rating + agency + outlook
- Save. Point at the auto-computed YTM and current yield. "I didn't type these — they came from the inputs."

**6:00 — Add tags and badges (1 min)**
- Switch to the Tags tab. Add `featured` if you want it on the homepage row.
- Badges tab. Add `closing-soon` if relevant.

**7:00 — Preview + publish (1 min)**
- Click Preview to see the public card.
- Change status from `draft` to `active`. Save.
- Open the public site in another tab → bond appears in the listing.

**8:00 — Wrap (30 sec)**
- "That's it. Two collections, about 5 minutes of typing once you have the data."

---

## Video 3 — "Editing a page with the page builder + live preview" (~6 min)

**Audience**: Saaransh or a content editor.
**Goal**: confidence using the page-builder, the insert-block panel, drag reordering, and live preview.

**Recording setup**: super-admin or content_editor. Open the homepage Page in admin.

### Outline

**0:00 — Intro (20 sec)**
- "Pages on this site are built from blocks. We'll edit the homepage to add a new CTA banner and move it around."

**0:20 — Tour of an existing page (1 min)**
- Open the home Page. Show the title + slug + status + Layout tab.
- Scroll the layout — each row is one block (Hero, Featured Bonds, Stats, etc.).

**1:20 — The Insert block panel (1.5 min)**
- Point at the panel above the layout list.
- "Pick a block type — 14 options. Then pick where it goes. Then click Insert."
- Demo: insert a CTA Banner block after the Hero. Show it appear in the layout list.

**2:50 — Editing the new block (1.5 min)**
- Expand the new CTA Banner row. Fill headline, subheadline, primary CTA (label + link).
- "Notice the link auto-points to `/enquire` — that's the safe default per our rule of Enquire-Now-only CTAs."

**4:20 — Reordering and the ⋯ menu (45 sec)**
- Drag the new CTA above the Featured Bonds row. Show the rows reflow.
- Open the `⋯` menu on a row. Walk through Duplicate / Remove / Add row above / Add row below.

**5:05 — Live preview (45 sec)**
- Click Preview button. Side-by-side iframe opens.
- Make a small edit (headline text). Preview updates within a second.
- Note: "Some blocks like Featured-by-Tag show a placeholder in preview — save the page to see them render properly."

**5:50 — Save + publish (10 sec)**
- Save. Open the public homepage → new CTA appears.

**6:00 — Wrap (5 sec)**
- "That's the page builder. Same flow works on every Page."

---

## Recording tips

- **Resolution**: record at 1440x900 or higher so admin field labels stay legible.
- **Browser zoom**: 100%. Lighthouse-level zoom messes with iframe live preview.
- **Audio**: external mic if possible; built-in laptop mic is OK if the room is quiet.
- **Length**: don't exceed the listed time — short videos get watched, long ones don't.
- **Privacy**: edit out the admin password input frames. Don't show real lead data; if you must demo Leads, use a seeded fake lead from `seed:leads` in a dev environment.
- **Hosting**: upload to Loom under a workspace Aadi controls. Set sharing to "Anyone with the link" but disable comments. Share links via the admin guide as you finalize them.
