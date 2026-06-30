# Admin guide — Satyakii Finadvisors site

Day-one playbook for managing content, leads, and settings from the
Payload admin at `/admin`. Each section maps to a sidebar item.

---

## 1. Logging in, passwords, and roles

**URL**: `https://satyakiifinadvisors.com/admin`

**Roles**:
| Role | Can see | Can edit |
|---|---|---|
| Super Admin | Everything | Everything (including Users, Compliance, Email Settings) |
| Content Editor | Pages, Insights, Banners, FAQs, Tags, Badges, Media, Menus, Team | Same — read + edit, delete is super-admin only |
| Product Manager | Bonds, Mutual Funds, Other Products, Issuers, AMCs | Same — read + edit |
| Sales | Leads only | Read + edit (cannot delete) |

**First login**: super-admin uses the email + password from the launch seed. **Rotate immediately** to a strong password (16+ chars, password manager generated).

**Forgot password**: click "Forgot password" on the login page. A reset link emails to your address. Link expires in 1 hour. If SMTP is misconfigured, ask the super-admin to reset via DB (see `deployment.md`).

**Account lockout**: 5 wrong passwords in 15 minutes locks the account for 15 minutes. Wait it out or have a super-admin unlock.

**Common mistakes**: trying to demote the last super_admin (blocked — promote someone else first); using the same email for two roles (emails are unique per user).

---

## 2. Managing bonds

**Sidebar**: Catalog → Bonds.

### Add a new bond
1. **Verify the Issuer exists** — Catalog → Issuers. If not, create it first (name, type, default credit rating, SEBI registration).
2. **Create New** under Bonds.
3. **Required fields**:
   - ISIN (12 chars, format-validated)
   - Display Name
   - Issuer (relationship dropdown)
   - **Listing**: NSE / BSE / Both — **never Unlisted** (validator will reject)
   - Security Type (Secured / Unsecured)
   - Payout Structure & Frequency
   - Coupon Rate, Coupon Basis (Fixed / Floating / Step-up)
   - Face Value, Current Price per Bond
   - Settlement Date, Issue Date, First Coupon Date, Maturity Date
   - Credit Rating + Agency + Outlook
4. **Save**. YTM, Current Yield, Accrued Interest, and Days to Maturity are computed automatically — do not type them in.
5. **Status**: keep as `draft` while filling content. Switch to `active` to publish.
6. **Tags & Badges**: assign optionally to drive featured-row placement and visual badges.

### Edit an existing bond
- Use the row's "Edit" action.
- The auto-computed YTM refreshes on every save.
- "Live preview" tab on the right shows what the front-end card looks like.

### Common mistakes
- Setting `listing` to "Unlisted" — **blocked** by the validator (HR5).
- Skipping the issuer creation step and leaving Issuer blank — bond won't render the issuer name on the public card.
- Setting coupon rate to a number above 30 (typo for 3.0) — no validator yet; double-check the value.
- Forgetting to set `featured` tag on bonds you want on the homepage row.

---

## 3. Managing mutual funds and AMCs

**Sidebar**: Catalog → Mutual Funds (and Catalog → AMCs).

### Workflow mirrors bonds
1. Ensure the AMC exists under Catalog → AMCs.
2. Create the MF scheme; required: scheme name, scheme code, AMC, category (Equity / Debt / Hybrid + subcategory), plan type (Direct / Regular), option (Growth / IDCW), NAV, AUM, expense ratio, riskometer level.
3. Returns (1Y / 3Y / 5Y / since inception) are inputs — update these via the admin when fresh AMC fact-sheets land. **No automated NAV feed in v1.** Plan a quarterly refresh cycle.
4. Save as `draft` while editing; flip to `active` to publish.

### Common mistakes
- Typing returns as decimals (0.18) instead of percentages (18). They display literally.
- Picking a category that doesn't match the actual asset allocation — affects tax-treatment language shown to users.

---

## 4. Managing pages (page builder + templates + live preview)

**Sidebar**: Content → Pages.

### Page builder basics
- A Page has a **slug** (URL path), **title**, **status** (draft/published), and a **Layout** of blocks.
- Blocks render top-to-bottom on the page.
- Available block types: Hero, Hero Carousel, Text Block, Two-Column, CTA Banner, Stats Counters, Logo Strip, Comparison Table, Calculator (YTM / FD-vs-Bond), Testimonials, Image Gallery, Featured by Tag, Featured by ID, FAQ Accordion.

### Inserting a block
- Use the **"Insert block"** panel above the layout list. Pick block type → pick position (top / after block N / bottom) → click Insert.
- Drag rows to reorder.
- Each row has a `⋯` menu with Duplicate / Remove / Add row above / Add row below.

### Templates
- Five `[TEMPLATE]` draft pages exist (Landing, About, Product Detail Marketing, Long-form Article, Simple CTA). Duplicate one via the `⋯` menu → "Duplicate", then rename and fill content. Saves you starting from a blank canvas.

### Live preview
- Click "Preview" in the editor toolbar. Opens a side-by-side iframe showing the front-end rendering of your current draft. Re-renders on every change.
- Some blocks (Featured-by-Tag, Featured-by-ID, FAQ Accordion, Calculator) show a placeholder in preview because they fetch DB records; save the page to see them render properly.

### Common mistakes
- Forgetting to set status to `published` after editing.
- Removing the slug accidentally — page disappears from public site.
- Using slugs that collide with reserved routes (`bonds`, `mutual-funds`, `insights`, etc.) — those will 404; the catch-all filters them out.

### Pages you CANNOT edit from admin

Several marketing routes are hand-coded by the developer and do not read from the Pages collection:

| URL | Source file (developer edits this) |
|---|---|
| `/mutual-funds` (when listing flag is OFF) | `components/marketing/MutualFundsPage.tsx` |
| `/products` (when listing flag is OFF) | `components/marketing/OtherProductsPage.tsx` |
| `/why-bonds` | `components/marketing/WhyBondsPage.tsx` |
| `/about` | `components/marketing/AboutPage.tsx` |
| `/contact` | `app/(frontend)/contact/page.tsx` |

The Pages records `mutual-funds`, `more-products`, and `about` still exist in your admin (and carry an `adminNote` flagging this), but editing them changes nothing on the public site. To request copy changes on any of these pages, contact the developer (Aadi — somaiya.aadi@gmail.com).

> **About `/about` specifically.** The page is the founder bio for Saaransh Sonie. Facts on it (years of experience, past firms, families served, cumulative transactions advised, certifications) are pinned in code so they can't drift accidentally. To update any of these, ask Aadi to edit `components/marketing/AboutPage.tsx`. The page DOES read the SEBI / AMFI / IRDAI registration numbers live from Admin → Globals → Compliance, so updating those there flows through automatically.

This is a deliberate trade-off: those two pages are the highest-design-touch routes on the site (custom illustrations, tables, accordions, alternating layouts). Maintaining the same visual quality through the page-builder would require many one-off block types. When the listing flags `mutualFundsListingEnabled` / `otherProductsListingEnabled` are flipped ON in `Site Settings`, those routes switch to the catalog listing UI and the marketing pages become unreachable until the flags are flipped off again.

---

## 5. Managing insights / blog

**Sidebar**: Content → Insights.

### Add an insight
1. **Create New**.
2. Required: title, slug (auto from title), excerpt (≤300 chars), cover image (upload to Media first), main rich-text content, author (relationship to Team — make sure the author exists in Content → Team), category.
3. Optional: tags, content blocks (after the main rich text), related insights.
4. Reading time auto-computes from word count.
5. Status `published` to go live; `draft` while editing.

### Rich-text editor tips
- Heading levels 2 and 3 auto-generate the **Table of Contents** on the public detail page (desktop sidebar). Use them to structure the article.
- Images inside the body must have alt text — drives SEO and accessibility.
- Links auto-detect external vs internal; external open in new tab.

### Common mistakes
- Missing author (required field, blocks save).
- No cover image (also required).
- Excerpt over 300 chars — validator rejects.

---

## 6. Managing tags and badges

**Sidebar**: Content → Tags / Content → Badges.

### Tags
- Categorize bonds / MFs / other products. Drives `Featured by Tag` block content and the filter chips on listing pages.
- A tag has: name, slug (auto), color (hex), `appliesTo` (which collections it can attach to).

### Badges
- Visual decoration on product cards ("Closing Soon", "High Yield", "New Issue").
- Has: name, label (display text), color, background color, `appliesTo`.

### Common mistakes
- Setting `appliesTo` too narrowly — tag won't appear in the relationship dropdown on bonds/MFs.
- Choosing a low-contrast color combo on a badge (e.g. yellow text on white) — accessibility issue.

---

## 7. Compliance global (super-admin only)

**Sidebar**: Globals → Compliance.

This is the single source of truth for every registration number, AP code,
SEBI reference, and grievance officer detail shown on the site.

**Sections**:
- LLP details (CIN, PAN, registered address)
- Authorised Person codes (SMC Global, Prudent Corporate)
- SEBI registration references
- Grievance Officer (name, designation, email, phone, response timeline)
- Escalation path text

**Where it shows up**: footer of every page, product card disclaimers, grievance redressal page, emails sent to leads, structured-data Organization schema.

**Rule**: never hardcode any of this anywhere in pages, insights, or emails. Always reference it from the Compliance global. If a number changes (a registration renewed, a new AP code), update here and the entire site refreshes.

### Common mistakes
- Entering registration numbers with extra spaces or hyphens that don't match the regulator's exact format.
- Forgetting to update the response timeline after policy changes — the timeline shows in the consent confirmation email.

---

## 8. Email Settings (super-admin only)

**Sidebar**: Globals → Email Settings.

SMTP credentials for outbound mail (lead confirmations, owner notifications, unsubscribe links, admin password resets).

**Required**:
- SMTP host, port, user, password (use an app password, not your main account password)
- `From` address (e.g. `noreply@satyakiifinadvisors.com`)
- `Reply-To` address (e.g. `info@satyakiifinadvisors.com`)
- Lead owner email (where new-lead notifications land)
- Editable templates: lead confirmation, owner notification, unsubscribe confirmation

**Toggle**: `Sending enabled` — flip off in maintenance windows to suppress all outbound mail without uninstalling SMTP.

### Common mistakes
- Using a regular Gmail password instead of an app password — Gmail rejects with auth failure. Generate an app password at https://myaccount.google.com/apppasswords.
- Setting `From` to an address not authorised on the SMTP server — mail bounces or lands in spam.
- Disabling sending and forgetting to re-enable — leads will arrive in CRM but no one gets notified.

---

## 9. Leads / CRM workflow

**Sidebar**: CRM → Leads (visible to super_admin and sales only).

### Lead lifecycle
1. Visitor submits the enquiry form on the public site.
2. New lead row created. Status: `new`. Confirmation email sent to lead. Notification email sent to lead owner (from Email Settings).
3. **Sales** picks up the lead from the admin, edits the status, adds internal notes, optionally assigns to a team member.
4. Status options: `new` → `contacted` → `qualified` / `not_interested` / `unsubscribed` → `converted` / `closed`.

### Important fields
- Source: which product (bond / MF / other / general) and which slug the lead came from.
- Snapshot: the product's price, YTM, etc. **at the moment of enquiry** — useful 3 months later when prices have moved.
- Consent records: three separate timestamps for contact / marketing / WhatsApp consent.
- UTM params and referrer URL.

### Privacy
- Consent withdrawn timestamp + reason field captures unsubscribes.
- Lead delete is super-admin only (audit log captures the deletion).
- For DPDP compliance, deletion requests should be handled within 30 days.

### Common mistakes
- Editing the `snapshot` field — it's meant to be a frozen point-in-time record. Don't update.
- Marking a lead `converted` without filling the dealClosedAt / dealValue fields.

---

## 10. Audit logs and user activity

**Sidebar**: Admin → Audit logs (super-admin only).

### What's logged
- Every login (success, logout) and every collection create / update / delete.
- Each row captures: timestamp, event type, user email + role, IP, user agent, affected collection + ID + display name, changed field keys for updates.
- Logs are append-only — even super-admin cannot edit a log entry.

### Viewing activity for a specific user
1. Open the user's record under Admin → Users.
2. The description links to a pre-filtered audit log view (`/admin/collections/audit-logs?where[userId][equals]=<id>`).
3. Use the filter bar to narrow by date range or event type.

### Retention
- No auto-purge. Logs accumulate forever unless manually cleared.
- To prune logs older than 90 days, hit `POST /api/admin/audit-logs/cleanup` while logged in as super_admin. Optional `?days=N` to override the window.
- Recommended cadence: run cleanup quarterly. Snapshot the DB before each run.

### Common mistakes
- Deleting audit logs to "clean up" — destroys evidence during incident response. Don't.
- Treating the audit log as comprehensive — it doesn't capture every form interaction, just persisted changes.

---

## 11. Site Settings (feature flags)

**Sidebar**: Globals → Site Settings.

Switches that hide or show entire sections of the public site without code changes.

| Flag | Effect when off |
|---|---|
| `mutualFundsListingEnabled` | `/mutual-funds` shows marketing-only fallback page, no scheme catalog |
| `otherProductsListingEnabled` | Same for `/products` |
| `preIPOEnabled` | `/pre-ipo` shows fallback |
| `insightsCommentsEnabled` | (currently informational only — no comments feature shipped) |

**Use case**: at launch you may not have real MF or Other Products data yet. Turn the flags off → public visitors see a clean "coming soon" marketing page instead of an empty grid. Flip on once content is ready.

### Common mistakes
- Flipping a flag on while the underlying catalog is empty — visitors land on a blank grid.

---

## 12. What to do if something looks wrong

| Symptom | First check | Escalate to |
|---|---|---|
| Public site shows old content after I save | Hard-refresh (Ctrl+Shift+R). Check Next ISR cache may need ~60s to revalidate | Aadi if persists |
| Login lockout | Wait 15 minutes, or have another super_admin unlock | Aadi if no other super_admin |
| Email not arriving (lead confirmations, password reset) | Globals → Email Settings → check `sendingEnabled` is true; check SMTP credentials are current | Aadi if SMTP looks fine but mail still missing |
| Bond YTM looks wrong | Re-save the bond — auto-compute runs on every save. If still wrong, check inputs (coupon, dates) | Aadi if math seems off |
| Site is down (5xx errors) | Check the deploy platform status page (Vercel / AWS) | Aadi immediately |
| Audit log shows a login from an unfamiliar IP | Rotate super_admin password immediately; review the user's recent activity log | Aadi within the hour |
| Compliance number on the footer is stale | Globals → Compliance → update; site refreshes within a minute | — |
| Lead form submissions failing | Check `/api/lead-submit` returns 200; check Turnstile site key / secret in env; check honeypot trip rate in logs | Aadi |

**Escalation contacts** (fill these in before launch):
- **Saaransh** (Super Admin / Partner): _____
- **Aadi** (Developer): somaiya.aadi@gmail.com
- **DB / Hosting** support: depends on platform — Vercel chat for Vercel; AWS support plan for RDS

**Incident response runbook**: see [`security.md`](security.md) §10.
