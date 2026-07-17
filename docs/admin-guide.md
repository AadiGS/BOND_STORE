# Admin guide — Satyakii Finadvisors site

Playbook for managing the site from the Payload admin at
`https://satyakiifinadvisors.com/admin`. Each section maps to a sidebar item.

**Bonds are the heart of this site — [Section 2](#2-bonds--the-complete-guide) covers
them in full, with a worked example for every bond type. Read that section before
creating your first bond.**

---

## 1. Logging in, passwords, and roles

**URL**: `https://satyakiifinadvisors.com/admin`

**Roles**:
| Role | Can see | Can edit |
|---|---|---|
| Super Admin | Everything | Everything (including Users, Compliance, Email Settings) |
| Content Editor | Pages, Insights, Banners, FAQs, Tags, Badges, Media, Menus, Team | Same — read + edit; delete is super-admin only |
| Product Manager | Bonds, Mutual Funds, Other Products, Issuers, AMCs | Same — read + edit |
| Sales | Leads only | Read + edit (cannot delete) |

**Account lockout**: 5 wrong passwords locks the account for 15 minutes. Wait it
out, or have another super-admin unlock it. Sessions expire after 2 hours.

**Forgot password**: click "Forgot password" on the login page (needs working SMTP —
see §9).

### The "Save button is greyed out" gotcha

Payload has **no separate "Edit" button**. Opening a document *is* editing it — the
fields are live immediately. The **Save** button stays disabled (with a
🚫 not-allowed cursor) until you actually change something. That is normal, not a
bug. Click into a field, type, and Save lights up.

**Common mistakes**
- Trying to demote or delete the last super_admin — blocked. Promote someone else first.
- Reusing an email across two users — emails are unique.

---

## 2. Bonds — the complete guide

**Sidebar**: Catalog → Bonds.

### 2.1 The one thing you must understand: Target YTM drives the price

This is the most important concept on the whole site, and it is the opposite of
what most people expect:

> **You enter the Target YTM. The system calculates the price.**
> You never type a price.

| Field | Who sets it | Changes over time? |
|---|---|---|
| **Target YTM (%)** | **You** — the source of truth | No. Stays fixed until you change it. |
| **Price per Bond** | **The system** — derived, read-only | **Yes — recalculated every day.** |

**Why?** A bond's price naturally drifts every single day as it moves closer to
maturity and as interest accrues, *even when nothing about the deal has changed*.
If you typed a price in by hand, it would be stale by tomorrow. By fixing the
yield you're offering and letting the system derive today's price from the
remaining cashflows, the number on the site is always correct and internally
consistent.

**So: to change the price, change the Target YTM.** The `Price per Bond` field is
read-only on purpose — it's an output, not an input.

The price is recalculated automatically every day by the Price Refresh job
(§3), and it's also recalculated live on every page view, so the public site never
shows a stale number.

### 2.2 Fields you never type (auto-computed, read-only)

Leave every one of these alone — the system fills them in:

- **Price per Bond** — derived from Target YTM
- **YTM (computed)** — the yield implied by today's price
- **Current Yield (computed)**
- **Accrued Interest (computed)**
- **Days to Next Coupon / Next Coupon Date**
- **Tenure Remaining / Tenure Bucket**
- **Price as of** — the date the price reflects
- The full **cashflow schedule** and all **record dates** (generated for you)

There is a **Live Yield Preview** panel in the bond editor that recalculates as you
type, so you can sanity-check your inputs *before* saving.

### 2.3 Before you create a bond: the Issuer must exist

Catalog → **Issuers** → check the issuer is there. If not, create it first (name,
type, sector, credit rating, website). A bond with no issuer won't render the
issuer name on its public card.

> **Note:** You cannot delete an issuer that still has bonds attached — you'll get a
> clear message telling you how many bonds reference it. Reassign or delete those
> bonds first.

### 2.4 Fields required on every bond (all four types)

| Field | Notes |
|---|---|
| **ISIN** | 12 characters, format-validated (e.g. `INE836K07320`) |
| **Display Name** | What shows on the card |
| **Issuer** | Relationship — must already exist |
| **Listing** | NSE / BSE / Both — **never Unlisted** (the validator rejects it) |
| **Security Type** | Secured / Unsecured (+ Asset Cover Ratio if secured) |
| **Face Value** | Per-bond, in INR — typically 1,000 or 1,00,000 |
| **Target YTM (%)** | The pricing input — see §2.1 |
| **Issue Date** & **Maturity Date** | Maturity must be in the future |
| **Credit Rating** + **Rating Agency** | e.g. `AA+` / CRISIL |
| **Min Order Qty** | Defaults to 1 |
| **Payout Structure** | Picks which of the four flows below applies |

**Risk factors are optional.** Add them if there's something specific worth calling
out. The bond page always shows the standard debt-securities risk disclaimer
regardless, so leaving this empty is safe and compliant.

### 2.5 The four Payout Structures

Choosing the **Payout Structure** changes which fields appear. This is the single
most important choice on the form — pick it first.

| Structure | Coupon rate? | Interest paid… | Needs Redemption Value? |
|---|---|---|---|
| **Fixed Periodic** | Yes, fixed | Monthly/Quarterly/Semi-Annual/Annual | No |
| **Variable Periodic** | Yes, via a rate schedule | Monthly/Quarterly/Semi-Annual/Annual | No |
| **Zero Coupon** | **No — none exists** | Once, at maturity | **Yes** |
| **Cumulative** | Yes | Once, at maturity (accrues until then) | **Yes** |

---

### Example A — Fixed Periodic (the most common NCD)

*A 9.25% NCD paying interest every quarter.*

| Field | Value |
|---|---|
| Payout Structure | **Fixed Periodic** |
| Coupon Rate | `9.25` (= 9.25% p.a.) |
| Coupon Basis | Fixed |
| Payout Frequency | Quarterly |
| First Coupon Date | the first interest payment date from the offer doc |
| Record Date Offset | `15` (default) |
| Face Value | `1000` |
| Target YTM (%) | `8.90` |

**What happens:** the system builds the full quarterly coupon schedule to maturity,
generates every record date (payment date − 15 days), then prices the bond by
discounting those remaining cashflows at 8.90%.

**Card shows:** `Coupon 9.25% p.a.` · `Payout Quarterly` · plus Current Yield and
Accrued Interest.

> **Coupon Rate ≠ Target YTM.** Coupon is what the issuer contractually pays
> (9.25%). Target YTM is the return you're offering the investor (8.90%). They are
> different numbers and are *supposed* to differ — that difference is exactly what
> makes the price sit above or below face value. **Never put the YTM in the Coupon
> Rate box.**

---

### Example B — Zero Coupon (real, live on the site)

*EDEL Finance Company Ltd. — no interest is ever paid; you buy below the redemption
value and get one lump sum at maturity.*

| Field | Value |
|---|---|
| Payout Structure | **Zero Coupon** |
| Coupon Rate | *(hidden — a zero-coupon bond has none)* |
| Payout Frequency | *(hidden — nothing is paid until maturity)* |
| Face Value | `100000` |
| **Redemption / Maturity Value** | `134398` ← **the amount actually paid at maturity** |
| Target YTM (%) | `10.45` |
| Maturity Date | 30 Apr 2029 |

**Result:** system-derived price ≈ **₹1,01,942**. Card shows `Coupon Zero Coupon` ·
`Payout At Maturity` · `Maturity Value ₹1,34,398` · `YTM 10.45%`.

> ### ⚠️ The single most important field on a zero-coupon bond
>
> **Redemption / Maturity Value is NOT the face value.** It is the total rupees the
> investor actually receives at maturity — read it off the offer document.
>
> Face value here is ₹1,00,000 but the investor receives **₹1,34,398**. If you leave
> this blank or copy the face value in, the yield comes out badly wrong — often
> **negative** — because the bond is priced above its face value. The form now
> blocks you from saving without it, on purpose.

---

### Example C — Cumulative

*Interest is contractually earned every year but never paid out — it accumulates
and is handed over with the principal at redemption. The investor receives nothing
in the interim.*

Using the classic case — ₹1,00,000 at 9% for 3 years. Instead of paying ₹9,000 a
year, the issuer accumulates it:

| Field | Value |
|---|---|
| Payout Structure | **Cumulative (Paid at Maturity)** |
| Coupon Rate | `9` ← the contractual rate; **required** |
| Compounding Frequency | *leave BLANK* unless the offer doc states it (see below) |
| Payout Frequency | *(hidden — cumulative always pays at maturity)* |
| Face Value | `100000` |
| **Redemption / Maturity Value** | `129503` ← from the offer document |
| Target YTM (%) | `9.00` |

**Card shows:** `Coupon 9.00% (Cumulative)` · `Payout At Maturity` ·
`Maturity Value ₹1,29,503` · `YTM 9.00%`.

> **Compounding Frequency is optional — leave it blank.**
>
> Indian issuers (REC, NABARD, L&T, Tata Capital, Edel…) almost never publish the
> compounding basis. They just give you **Coupon → Redemption Value**. Blank means
> *"the issuer doesn't specify"* — which is the honest, normal case. Only fill it in
> if the offer document explicitly says "compounded quarterly" (etc.).
>
> There is deliberately **no "N/A" option**: compounding *does* apply to a
> cumulative bond, it simply isn't published. Claiming "not applicable" would be
> false.
>
> This is also why the card says `9% (Cumulative)` and **never** `9% compounded` —
> 9% compounded annually and 9% compounded quarterly are different investments, so
> we don't imply a basis we don't know. The real return is the **YTM**, shown
> separately.

> **Coupon Rate does not drive the YTM here.** For cumulative and zero-coupon bonds,
> YTM is calculated purely from **price vs. Redemption Value**. The coupon rate is
> shown to the investor as contractual disclosure only. These are independent
> fields — never derive one from the other.

---

### Example D — Variable / Floating Periodic

*A bond whose coupon rate changes on known dates.*

| Field | Value |
|---|---|
| Payout Structure | **Variable Periodic** |
| Coupon Basis | Floating |
| Payout Frequency | Quarterly |
| **Variable coupon schedule** | one row per rate change (see below) |
| Target YTM (%) | `9.10` |

The **Variable coupon schedule** is the pricing input — add one row per rate step:

| Effective From | Coupon Rate |
|---|---|
| 01 Apr 2026 | `8.50` |
| 01 Apr 2027 | `9.00` |
| 01 Apr 2028 | `9.50` |

Each coupon uses whichever rate is in effect at the start of its interest period.
The full schedule, record dates and redemption are generated automatically.

> The **Coupon Formula / Benchmark / Spread** fields further down are *descriptive
> only* — they're published to explain the deal to investors, but they do **not**
> affect the price. Only the rate schedule above does.

---

### 2.6 Publishing a bond

1. Keep **Status = `draft`** while you fill things in.
2. Check the **Live Yield Preview** panel — does the price/YTM look sane?
3. Flip **Status = `active`** to publish it to the public site.
4. Optionally attach **Tags** (drives the featured rows) and **Badges**
   ("Closing Soon", "High Yield").

Saving triggers an automatic refresh of the public pages — no redeploy needed.

### 2.7 Common mistakes with bonds

| Mistake | What happens |
|---|---|
| Typing a price in by hand | Not possible — the field is read-only. Change the **Target YTM** instead. |
| Putting the YTM in the Coupon Rate box | Wrong coupon shown to investors, wrong price. They're different numbers. |
| Leaving Redemption Value blank on zero-coupon/cumulative | Save is blocked. (Before this was enforced, it produced a **negative YTM** on the live site.) |
| Copying Face Value into Redemption Value | Badly wrong — often negative — yield. |
| Forcing a Compounding Frequency you don't have | Invents data the issuer never published. Leave it blank. |
| Setting Listing = Unlisted | Blocked by the validator. Listed bonds only. |
| Coupon rate typed as `0.0925` instead of `9.25` | Displays literally as 0.09%. Use percentages. |
| Forgetting to switch Status to `active` | Bond never appears publicly. |

---

## 3. Price Refresh (keeping prices current)

**Sidebar**: Globals → **Price Refresh**.

Because price is derived from Target YTM, it must be recomputed as time passes.
A scheduled job does this for every active bond.

| Setting | Meaning |
|---|---|
| **Enabled** | Master on/off switch for the scheduled job |
| **Run time (IST, 24h)** | When it runs each day — set it *after* market close |
| **Days** | Weekdays (Mon–Fri) or Every day |
| **Run now** | Trigger an immediate refresh without waiting for the schedule |
| **Last run at** / **Last result** | Read-only audit of the most recent run |

**You generally don't need to touch this.** Use **Run now** if you've just changed a
Target YTM and want the stored price updated immediately.

> Even between runs the public site is never stale — prices are also recalculated
> live on every page view. The scheduled job keeps the *stored* values (used for
> sorting and the admin list view) current.

---

## 4. Mutual funds and AMCs

**Sidebar**: Catalog → Mutual Funds / AMCs.

1. Ensure the **AMC** exists first.
2. Create the scheme: scheme name, code, AMC, category, plan type (Direct/Regular),
   option (Growth/IDCW), NAV, AUM, expense ratio, riskometer.
3. Returns (1Y/3Y/5Y/inception) are **manual inputs** — there is no automated NAV
   feed. Refresh them when fresh fact-sheets land (a quarterly cadence works).
4. `draft` → `active` to publish.

**Common mistakes**: typing returns as `0.18` instead of `18`; picking a category
that doesn't match the actual asset allocation (it drives the tax language shown).

---

## 5. Pages (page builder)

**Sidebar**: Content → Pages.

- A Page = **slug** + **title** + **status** + a **Layout** of blocks rendered
  top-to-bottom.
- Insert blocks with the "Insert block" panel; drag to reorder; each row has a `⋯`
  menu (Duplicate / Remove / Add above / Add below).
- Five `[TEMPLATE]` draft pages exist — duplicate one instead of starting blank.
- **Preview** shows a live side-by-side render. Blocks that fetch DB records
  (Featured-by-Tag, FAQ Accordion, Calculator) only render fully after saving.

### Pages you CANNOT edit from admin

These routes are hand-coded and ignore the Pages collection:

| URL | Source file (developer edits) |
|---|---|
| `/why-bonds` | `components/marketing/WhyBondsPage.tsx` |
| `/about` | `components/marketing/AboutPage.tsx` |
| `/contact` | `app/(frontend)/contact/page.tsx` |
| `/mutual-funds`, `/products` (when listing flags are OFF) | `components/marketing/*.tsx` |

Pages records for these still exist (with an `adminNote` saying so) but editing them
changes nothing publicly. Contact Aadi for copy changes.

> `/about` reads the SEBI / AMFI / IRDAI numbers **live** from Globals → Compliance,
> so updating those there does flow through automatically.

**Common mistakes**: forgetting to set status `published`; using a slug that
collides with a reserved route (`bonds`, `mutual-funds`, `insights`…) — those 404.

---

## 6. Insights / blog

**Sidebar**: Content → Insights.

Required: title, slug (auto), excerpt (≤300 chars), cover image, body, author
(must exist in Content → Team), category. Reading time auto-computes.

- Heading levels **2 and 3** build the Table of Contents on the public page.
- Images in the body need alt text.

**Common mistakes**: missing author or cover image (both block save); excerpt over
300 chars.

---

## 7. Tags and badges

**Sidebar**: Content → Tags / Badges.

- **Tags** categorise products, drive `Featured by Tag` blocks and filter chips.
- **Badges** are visual card decorations ("Closing Soon", "High Yield").
- Both have an `appliesTo` — set it too narrowly and the tag won't appear in the
  bond/MF dropdown.

---

## 8. Compliance global (super-admin only)

**Sidebar**: Globals → Compliance.

Single source of truth for **every** registration number and grievance detail on the
site: principal brokers (Prudent, SMC Global, Kedia Capital) + their SEBI numbers,
LLPIN, PAN, GSTIN, registered address, grievance officer, retention windows.

**Shows up in**: footer, product-card disclaimers, grievance page, privacy/terms
pages, lead emails, `/llms.txt`, and the Organization structured data.

**Rule**: never hardcode these anywhere else. Update here → the whole site follows.

> Legal pages use `{{compliance.*}}` placeholders. If you see a literal
> `{{compliance.registeredAddress}}` on a public page, that field is **empty** in
> this global — fill it in and it resolves. (That's deliberate: a visible token is
> better than a silently blank legal page.)

---

## 9. Email Settings (super-admin only)

**Sidebar**: Globals → Email Settings.

SMTP for lead confirmations, owner notifications, unsubscribes, password resets.

- Use an **app password**, never your main mailbox password
  (https://myaccount.google.com/apppasswords).
- `From` must be an address the SMTP server is authorised to send as.
- **Sending enabled** toggle suppresses all outbound mail during maintenance —
  remember to turn it back on.

---

## 10. Leads / CRM

**Sidebar**: CRM → Leads (super_admin + sales).

`new` → `contacted` → `qualified` / `not_interested` → `converted` / `closed`.

- **Snapshot** captures the product's price/YTM *at the moment of enquiry* — it's a
  frozen record. Don't edit it.
- Three separate consent timestamps (contact / marketing / WhatsApp).
- Delete is super-admin only and is audit-logged. Handle DPDP deletion requests
  within 30 days.

> **Customers** cannot be deleted while invoices, secure files, or converted leads
> still reference them — you'll get a message naming exactly what's blocking it.

---

## 11. Audit logs

**Sidebar**: Admin → Audit logs (super-admin only).

Append-only record of every login and every create/update/delete: timestamp, user,
role, IP, collection, record, changed fields.

- Per-user activity: open the user under Admin → Users and follow the link in the
  description.
- **No auto-purge.** To prune >90 days: `POST /api/admin/audit-logs/cleanup` while
  logged in as super_admin (`?days=N` to override). Snapshot the DB first.
- Never delete logs to "tidy up" — they're your incident-response evidence.

---

## 12. Site Settings (feature flags)

**Sidebar**: Globals → Site Settings.

| Flag | Effect when OFF |
|---|---|
| `mutualFundsListingEnabled` | `/mutual-funds` shows the marketing page instead of the scheme catalog; MF detail pages 404 |
| `otherProductsListingEnabled` | Same for `/products` |
| `preIPOPageEnabled` | `/pre-ipo` shows a fallback |
| `insightsEnabled` | `/insights` is hidden/404 |
| `featuredBlocksRenderMF` / `featuredBlocksRenderOtherProducts` | Featured blocks skip those product types |
| `showMutualFundsInNav` / `showPreIPOInNav` / `showMoreProductsInNav` | Hides the nav item |
| `moreProductsNavLabel` | Text of the "Other Products" nav item |

**Use case**: keep listings OFF until you have real catalog data, so visitors see a
polished marketing page instead of an empty grid.

> These flags also control the sitemap — URLs for disabled sections are excluded so
> search engines never get dead links.

---

## 13. Analytics

Google Analytics 4 (`G-BBPV34N6ER`) is live and **consent-gated** — it only loads
after a visitor accepts analytics cookies.

Tracked: page views, `enquire_click` (every Enquire CTA, tagged by product),
`form_start`, `generate_lead` (submission), `form_submit_error`, `whatsapp_click`.

View it at [analytics.google.com](https://analytics.google.com). To see the
drop-off funnel, build an Explore → Funnel with
`enquire_click → form_start → generate_lead`.

> Don't enable **Google Signals** / advertising features in GA4 without telling the
> developer — the Cookie Policy states we use no advertising or cross-site tracking,
> and turning that on would make it untrue.

---

## 14. What to do if something looks wrong

| Symptom | First check | Escalate to |
|---|---|---|
| Save button greyed out | Normal — change a field first (see §1) | — |
| Bond price looks wrong | Change the **Target YTM**, not the price. Check Face Value and dates. | Aadi if math seems off |
| Zero-coupon / cumulative YTM looks wrong or negative | **Redemption / Maturity Value** is almost certainly wrong or set to face value | — |
| Price hasn't updated | Globals → Price Refresh → **Run now**; check `Enabled` | Aadi |
| Public site shows old content | Hard-refresh (Ctrl+Shift+R). Saves trigger a refresh automatically | Aadi if it persists |
| Login lockout | Wait 15 min or ask another super_admin | Aadi if no other super_admin |
| Email not arriving | Globals → Email Settings → `Sending enabled`, check SMTP credentials | Aadi |
| `{{compliance.something}}` visible on a page | That field is empty in Globals → Compliance | — |
| Site down (5xx) | — | Aadi immediately |
| Audit log shows an unfamiliar IP | Rotate the super_admin password now, review that user's activity | Aadi within the hour |

**Escalation contacts**
- **Saaransh** (Super Admin / Partner): saaransh@satyakiifinadvisors.com · 9820176774
- **Aadi** (Developer): somaiya.aadi@gmail.com
- **Hosting**: AWS Lightsail (app + nginx) · AWS RDS (database)

**Incident response runbook**: see [`security.md`](security.md) §10.
**Deployment / infra**: see [`deployment.md`](deployment.md).
