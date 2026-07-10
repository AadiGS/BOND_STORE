import 'dotenv/config'
import { getPayload } from 'payload'

import { lexicalDoc, lexicalParagraphs } from '../globals/_lexical'
import config from '../payload.config'
import { logger } from '../lib/logger'
import { LEGAL_PAGES } from './_legal-pages'
import { MARKETING_PAGES } from './_marketing-pages'

type Block = Record<string, unknown> & { blockType: string }

/**
 * Marker carried on the Pages record with slug 'about'. The public /about
 * route is now rendered by components/marketing/AboutPage.tsx — the Page
 * record is preserved only for admin reference.
 */
const ABOUT_ADMIN_NOTE =
  'NOT RENDERED ON THE PUBLIC SITE. As of the Phase 25 build, /about is rendered by the custom-coded component components/marketing/AboutPage.tsx — this Page record is preserved for reference but no longer drives the route. To change copy, contact the developer (Aadi).'

async function ensureTag(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any,
  slug: string,
  name: string,
  appliesTo: string,
): Promise<string | number> {
  const existing = await payload.find({
    collection: 'tags',
    where: { slug: { equals: slug } },
    limit: 1,
  })
  if (existing.totalDocs > 0) return existing.docs[0].id
  const created = await payload.create({
    collection: 'tags',
    data: { slug, name, appliesTo, sortOrder: 10 },
  })
  return created.id
}


async function seedPages() {
  if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
    logger.error('DATABASE_URL / PAYLOAD_SECRET not set. Aborting seed.')
    process.exit(1)
  }

  const payload = await getPayload({ config })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const create = payload.create as (args: any) => Promise<{
    id: string | number
  }>

  const featuredBondsTagId = await ensureTag(
    payload,
    'featured',
    'Featured',
    'bonds',
  )
  const popularMfsTagId = await ensureTag(
    payload,
    'popular-mfs',
    'Popular',
    'mutual_funds',
  )

  const pages: Array<{
    slug: string
    title: string
    adminNote?: string
    layout: Block[]
  }> = [
    {
      slug: 'home',
      title: 'Home',
      layout: [
        {
          blockType: 'hero',
          headline: 'Curated Bonds and Mutual Funds — Information You Can Act On',
          subheadline:
            'Satyakii Finadvisors LLP — registered sub-broker of Prudent Corporate; referral partner for SMC Global and Kedia Capital. Browse listed offerings and enquire to transact offline.',
          backgroundOverlay: 'gradient_dark',
          alignment: 'left',
          ctaPrimary: { enabled: true, label: 'Enquire Now', link: '/enquire' },
          ctaSecondary: { enabled: true, label: 'Browse Bonds', link: '/bonds' },
          showStats: true,
          stats: [
            { label: 'Listed Bonds', value: '50', suffix: '+' },
            { label: 'Mutual Fund Schemes', value: '200', suffix: '+' },
            { label: 'Years in Practice', value: '20', suffix: '+' },
          ],
        },
        {
          blockType: 'featured-by-tag',
          headline: 'Featured Bonds',
          sourceCollection: 'bonds',
          tag: featuredBondsTagId,
          maxItems: 6,
          layout: 'grid_3',
          sortBy: 'listingPriority',
          viewAllLink: '/bonds',
        },
        {
          blockType: 'stats-counters',
          headline: 'Why investors choose Satyakii',
          stats: [
            { value: '20', suffix: '+', label: 'Years in advisory' },
            { value: '500', suffix: '+', label: 'Families served' },
            { value: '2', label: 'Principal brokers' },
          ],
          layout: 'grid_3',
          animate: true,
        },
        {
          blockType: 'featured-by-tag',
          headline: 'Popular Mutual Funds',
          sourceCollection: 'mutual_funds',
          tag: popularMfsTagId,
          maxItems: 6,
          layout: 'grid_3',
          sortBy: 'listingPriority',
          viewAllLink: '/mutual-funds',
        },
        {
          blockType: 'cta-banner',
          headline: 'Have a specific bond in mind?',
          subheadline: "Tell us the ISIN or share your goals — we'll send you a curated shortlist.",
          textColor: 'light',
          alignment: 'center',
          ctaPrimary: {
            enabled: true,
            label: 'Enquire Now',
            link: '/enquire',
            style: 'solid',
          },
        },
        {
          blockType: 'faq-accordion',
          headline: 'Frequently Asked Questions',
          source: 'from_collection',
          allowMultipleOpen: false,
          defaultOpen: 0,
        },
        {
          blockType: 'logo-strip',
          headline: 'Principals & Affiliations',
          logos: [],
          displayStyle: 'static',
          grayscale: true,
        },
      ],
    },
    {
      slug: 'about',
      title: 'About',
      // Carried in this seed so fresh installs pick up the marker.
      // For existing 'about' records, the post-loop sync (see below) writes
      // this same value on every seed run without touching layout/status.
      adminNote: ABOUT_ADMIN_NOTE,
      layout: [
        {
          blockType: 'hero',
          headline: 'About Satyakii Finadvisors LLP',
          subheadline: 'Independent advisory with a long track record in fixed income.',
          backgroundOverlay: 'dark',
          alignment: 'left',
          ctaPrimary: { enabled: false },
          ctaSecondary: { enabled: false },
          showStats: false,
        },
        {
          blockType: 'text-block',
          content: lexicalParagraphs([
            'Satyakii Finadvisors LLP is an advisory firm focused on listed bonds, mutual funds, and adjacent fixed-income solutions for retail and HNI investors.',
            'We work as a registered sub-broker of Prudent Corporate Advisory Services and a referral partner for SMC Global Securities and Kedia Capital.',
            'Our work is information-first: we research, present, and answer questions. Investors transact offline through the principal broker.',
          ]),
          width: 'medium',
          alignment: 'left',
        },
        {
          blockType: 'two-column',
          leftContent: {
            type: 'text',
            text: lexicalParagraphs([
              'Our vision: every middle-income family in India should have access to honest, jargon-free fixed-income advice — not just the top 1%.',
              'Our mission: educate, then enable. We never recommend a product without explaining why it fits, what could go wrong, and what the alternatives are.',
            ]),
          },
          rightContent: { type: 'text', text: lexicalParagraphs(['']) },
          columnRatio: '60_40',
          verticalAlignment: 'top',
        },
        {
          blockType: 'testimonials',
          headline: 'What our investors say',
          testimonials: [
            {
              quote:
                'Placeholder testimonial. Replace with a real, attributable quote before launch.',
              authorName: 'Anonymous Investor',
              authorTitle: 'Retired Educator, Pune',
              rating: 5,
            },
            {
              quote: 'Placeholder testimonial. Replace before launch.',
              authorName: 'Anonymous Investor',
              authorTitle: 'Small Business Owner, Mumbai',
              rating: 5,
            },
            {
              quote: 'Placeholder testimonial. Replace before launch.',
              authorName: 'Anonymous Investor',
              authorTitle: 'Software Engineer, Bengaluru',
              rating: 4,
            },
          ],
          layout: 'carousel',
        },
        {
          blockType: 'cta-banner',
          headline: 'Ready to chat?',
          textColor: 'light',
          alignment: 'center',
          ctaPrimary: {
            enabled: true,
            label: 'Enquire Now',
            link: '/enquire',
            style: 'solid',
          },
        },
      ],
    },
    {
      slug: 'why-bonds',
      title: 'Why Bonds',
      layout: [
        {
          blockType: 'hero',
          headline: 'Why consider bonds in your portfolio?',
          subheadline: 'Predictable cashflows, defined tenor, lower volatility than equity.',
          backgroundOverlay: 'gradient_dark',
          alignment: 'left',
          ctaPrimary: { enabled: true, label: 'Enquire Now', link: '/enquire' },
          showStats: false,
        },
        {
          blockType: 'text-block',
          content: lexicalParagraphs([
            'Bonds are a contract: an issuer borrows money from you, agrees to pay periodic coupon interest, and returns the principal at maturity.',
            'Listed corporate bonds in India are tradable on NSE and BSE, giving investors a secondary-market exit before maturity. Returns are indicative of the issuer\'s credit risk and prevailing rates.',
          ]),
          width: 'medium',
          alignment: 'left',
        },
        {
          blockType: 'comparison-table',
          headline: 'Bonds vs FDs vs Equity Mutual Funds',
          rows: [
            {
              rowLabel: 'Indicative Yield',
              values: [
                { columnLabel: 'Corporate Bond', cellValue: 'Indicative 8-11% p.a.', isHighlight: false },
                { columnLabel: 'Bank FD', cellValue: 'Indicative 6-7.5% p.a.', isHighlight: false },
                { columnLabel: 'Equity MF', cellValue: 'Historical 10-15% CAGR (not indicative of future)', isHighlight: false },
              ],
            },
            {
              rowLabel: 'Tenure',
              values: [
                { columnLabel: 'Corporate Bond', cellValue: '1-10 years', isHighlight: false },
                { columnLabel: 'Bank FD', cellValue: '7 days - 10 years', isHighlight: false },
                { columnLabel: 'Equity MF', cellValue: 'Open-ended', isHighlight: false },
              ],
            },
            {
              rowLabel: 'Risk',
              values: [
                { columnLabel: 'Corporate Bond', cellValue: 'Credit risk + duration risk', isHighlight: false },
                { columnLabel: 'Bank FD', cellValue: 'Bank risk; DICGC up to ₹5L', isHighlight: false },
                { columnLabel: 'Equity MF', cellValue: 'Market risk, high volatility', isHighlight: false },
              ],
            },
          ],
        },
        {
          blockType: 'calculator-embed',
          headline: 'Compare a bond to an FD',
          calculatorType: 'fd_vs_bond',
          showDefaults: true,
        },
        {
          blockType: 'faq-accordion',
          headline: 'Bond FAQs',
          source: 'manual',
          manualFAQs: [
            {
              question: 'Are listed bonds safe?',
              answer: lexicalParagraphs([
                'Bonds carry credit risk (issuer default) and duration risk (price moves with interest rates). They are not risk-free. Higher coupons usually signal higher risk.',
              ]),
            },
            {
              question: 'How is YTM different from coupon rate?',
              answer: lexicalParagraphs([
                'Coupon rate is what the issuer pays as interest each period, computed on face value. YTM is the indicative total return you earn if you hold to maturity at the current price — it accounts for premium/discount over face value.',
              ]),
            },
          ],
          allowMultipleOpen: false,
          defaultOpen: 0,
        },
        {
          blockType: 'cta-banner',
          headline: "Not sure which bond fits you?",
          subheadline: 'Share your goals and we will send a curated shortlist.',
          textColor: 'light',
          alignment: 'center',
          ctaPrimary: {
            enabled: true,
            label: 'Enquire Now',
            link: '/enquire',
            style: 'solid',
          },
        },
      ],
    },
    {
      slug: 'contact',
      title: 'Contact',
      layout: [
        {
          blockType: 'hero',
          headline: 'Get in touch',
          subheadline: 'We respond to every enquiry within one business day.',
          alignment: 'left',
          backgroundOverlay: 'none',
          ctaPrimary: { enabled: false },
          showStats: false,
        },
        {
          blockType: 'two-column',
          leftContent: {
            type: 'text',
            text: lexicalParagraphs([
              'Office: see address in the Brand global.',
              'Phone and email: see contact details in the Brand global.',
              'WhatsApp: see WhatsApp number in the Brand global.',
            ]),
          },
          rightContent: { type: 'text', text: lexicalParagraphs(['Map placeholder — replace with embedded Google Maps once frontend is wired.']) },
          columnRatio: '50_50',
          verticalAlignment: 'top',
        },
        {
          blockType: 'cta-banner',
          headline: 'Prefer email?',
          subheadline: 'Drop us a line — we will get back the same day.',
          textColor: 'light',
          alignment: 'center',
          ctaPrimary: {
            enabled: true,
            label: 'Enquire Now',
            link: '/enquire',
            style: 'solid',
          },
        },
      ],
    },
    // Legal pages (privacy-policy / terms / disclaimers / cookie-policy /
    // grievance-redressal) are upserted in a dedicated loop further below
    // so they can carry long-form Lexical content + adminNote AND respect
    // the "only overwrite when status === 'draft'" rule.
    // Marketing pages (mutual-funds, more-products) are upserted in a
    // dedicated loop further below via scripts/_marketing-pages.ts so
    // they can carry long-form Lexical content + adminNote AND respect
    // the "only overwrite when status === draft" rule.
    //
    // The deprecated /pre-ipo Page record is deleted (not seeded) — its
    // content has moved into the Other Products page as a section.
  ]

  for (const page of pages) {
    const existing = await payload.find({
      collection: 'pages',
      where: { slug: { equals: page.slug } },
      limit: 1,
    })
    if (existing.totalDocs > 0) {
      logger.info({ slug: page.slug }, 'Page already exists, skipping.')
      continue
    }
    const created = await create({
      collection: 'pages',
      data: {
        title: page.title,
        slug: page.slug,
        status: 'published',
        adminNote: page.adminNote,
        layout: page.layout,
      },
    })
    logger.info(
      { slug: page.slug, id: created.id },
      'Page seeded.',
    )
  }

  /* ─────────────── Sync adminNote on /about ───────────────
   * The /about route is rendered by a custom component. Whoever lands on the
   * Pages record needs a clear warning that editing it has no effect on the
   * public site. We re-sync this marker on every seed run because the main
   * 'pages' loop above is skip-if-exists and won't touch a published record.
   * Only the adminNote field is overwritten — layout / status / metaTitle are
   * left alone in case anyone has edited them for archival purposes.
   */
  {
    const existing = await payload.find({
      collection: 'pages',
      where: { slug: { equals: 'about' } },
      limit: 1,
      depth: 0,
    })
    if (existing.totalDocs > 0) {
      const doc = existing.docs[0] as { id: string | number; adminNote?: string }
      if (doc.adminNote !== ABOUT_ADMIN_NOTE) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (payload as any).update({
          collection: 'pages',
          id: doc.id,
          data: { adminNote: ABOUT_ADMIN_NOTE },
        })
        logger.info(
          { id: doc.id },
          'About page: adminNote synced (custom-coded route marker).',
        )
      }
    }
  }

  /* ─────────────────────── Legal pages upsert ───────────────────────
   * 5 statutory pages — privacy-policy / terms / disclaimers /
   * cookie-policy / grievance-redressal.
   *
   * Overwrite policy:
   *   - Page absent → create as 'draft' so counsel reviews before publish.
   *   - Page exists, status='draft' → refresh with seed content.
   *   - Page exists, status='published' AND contains the legacy placeholder
   *     string ("— placeholder.") → STILL overwrite. These are unfinished
   *     legacy pages from the previous seed; not real editor content.
   *   - Page exists, status='published' with real content → SKIP. An editor
   *     has reviewed and published; we must not trample. */

  // Detect the legacy "Replace with finalized legal copy from your lawyer"
  // placeholder so re-runs of this seed can replace it even on published pages.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isLegacyPlaceholder = (doc: any): boolean => {
    const layout = doc?.layout
    if (!Array.isArray(layout) || layout.length === 0) return false
    const serialized = JSON.stringify(layout)
    return (
      serialized.includes('— placeholder.') ||
      serialized.includes('— placeholder.') ||
      serialized.includes('placeholder. Replace with finalized legal copy')
    )
  }

  for (const lp of LEGAL_PAGES) {
    const block: Block = {
      blockType: 'text-block',
      content: lexicalDoc(lp.nodes),
      width: 'medium',
      alignment: 'left',
    }

    const existing = await payload.find({
      collection: 'pages',
      where: { slug: { equals: lp.slug } },
      limit: 1,
      depth: 0,
    })

    if (existing.totalDocs > 0) {
      const doc = existing.docs[0] as unknown as {
        id: string | number
        status?: string
        layout?: unknown
      }
      const isPlaceholder = isLegacyPlaceholder(doc)
      if (doc.status === 'published' && !isPlaceholder) {
        logger.info(
          { slug: lp.slug, id: doc.id },
          'Legal page already published with real content; skipping (admin-edited content preserved).',
        )
        continue
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (payload as any).update({
        collection: 'pages',
        id: doc.id,
        data: {
          title: lp.title,
          // Preserve published state if we are only replacing legacy placeholder.
          status: doc.status === 'published' ? 'published' : 'draft',
          metaTitle: lp.metaTitle,
          metaDescription: lp.metaDescription,
          adminNote: lp.adminNote,
          layout: [block],
        },
      })
      logger.info(
        { slug: lp.slug, id: doc.id, wasPlaceholder: isPlaceholder },
        isPlaceholder
          ? 'Legacy placeholder content replaced with full legal copy.'
          : 'Legal page draft refreshed with current seed content.',
      )
      continue
    }

    const created = await create({
      collection: 'pages',
      data: {
        title: lp.title,
        slug: lp.slug,
        status: 'draft',
        metaTitle: lp.metaTitle,
        metaDescription: lp.metaDescription,
        adminNote: lp.adminNote,
        layout: [block],
      },
    })
    logger.info(
      { slug: lp.slug, id: created.id, title: lp.title },
      'Legal page seeded as draft.',
    )
  }

  /* ───────────── Marketing pages upsert ─────────────
   * Mutual Funds and Other Products pages (Phase 13). Long-form layout
   * authored in scripts/_marketing-pages.ts. Same overwrite policy as
   * the legal pages: overwrite when existing page is `draft` or still
   * holds the auto-seeded short marketing layout from earlier phases;
   * preserve any admin-customised `published` content. */

  // Detect Phase-12 short marketing seeds (subheadline strings unique to the
  // pre-Phase-13 entries) so we can confidently overwrite them on re-run.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isAutoSeededMarketing = (doc: any): boolean => {
    const layout = doc?.layout
    if (!Array.isArray(layout) || layout.length === 0) return true
    const serialized = JSON.stringify(layout)
    return (
      serialized.includes(
        'We help you choose mutual fund schemes from leading AMCs',
      ) ||
      serialized.includes('Beyond bonds and mutual funds, we help with the rest') ||
      serialized.includes('Curated FDs from leading banks and NBFCs')
    )
  }

  for (const mp of MARKETING_PAGES) {
    const existing = await payload.find({
      collection: 'pages',
      where: { slug: { equals: mp.slug } },
      limit: 1,
      depth: 0,
    })

    if (existing.totalDocs > 0) {
      const doc = existing.docs[0] as unknown as {
        id: string | number
        status?: string
        layout?: unknown
      }
      const autoSeeded = isAutoSeededMarketing(doc)
      if (doc.status === 'published' && !autoSeeded) {
        logger.info(
          { slug: mp.slug, id: doc.id },
          'Marketing page already published with custom content; skipping.',
        )
        continue
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (payload as any).update({
        collection: 'pages',
        id: doc.id,
        data: {
          title: mp.title,
          status: doc.status === 'published' ? 'published' : 'draft',
          metaTitle: mp.metaTitle,
          metaDescription: mp.metaDescription,
          adminNote: mp.adminNote,
          layout: mp.layout,
        },
      })
      logger.info(
        { slug: mp.slug, id: doc.id, wasAutoSeeded: autoSeeded },
        autoSeeded
          ? 'Legacy auto-seeded marketing content replaced with full Phase-13 layout.'
          : 'Marketing draft refreshed with current seed content.',
      )
      continue
    }

    const created = await create({
      collection: 'pages',
      data: {
        title: mp.title,
        slug: mp.slug,
        status: 'draft',
        metaTitle: mp.metaTitle,
        metaDescription: mp.metaDescription,
        adminNote: mp.adminNote,
        layout: mp.layout,
      },
    })
    logger.info(
      { slug: mp.slug, id: created.id, title: mp.title },
      'Marketing page seeded as draft.',
    )
  }

  /* ───────────── Deprecated /pre-ipo Page cleanup ─────────────
   * Phase 13 folds Pre-IPO content into the Other Products page.
   * Delete the standalone `pre-ipo` Pages record so the catch-all
   * route does not resurrect it. Skip deletion if an admin has
   * customised it (status === 'published' AND layout was edited),
   * to avoid trampling content they may have wanted to preserve. */
  try {
    const found = await payload.find({
      collection: 'pages',
      where: { slug: { equals: 'pre-ipo' } },
      limit: 1,
      depth: 0,
    })
    if (found.totalDocs > 0) {
      const doc = found.docs[0] as unknown as {
        id: string | number
        status?: string
        layout?: unknown
      }
      const serialized = JSON.stringify(doc.layout ?? [])
      const isOldSeed =
        serialized.includes('Late-stage private equity access') ||
        serialized.includes('What pre-IPO investing means')
      if (doc.status === 'published' && !isOldSeed) {
        logger.info(
          { id: doc.id },
          'Pre-IPO page has custom published content; leaving in place. /pre-ipo route still redirects to /products.',
        )
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (payload as any).delete({ collection: 'pages', id: doc.id })
        logger.info(
          { id: doc.id },
          'Deprecated /pre-ipo Page deleted; content now lives within /products.',
        )
      }
    }
  } catch (err) {
    logger.warn({ err }, '/pre-ipo cleanup skipped.')
  }

  /* ───────────── Legacy legal-slug Page cleanup ─────────────
   * Earlier seed iterations created Pages at legacy short slugs (privacy,
   * cookies, grievance) that the Footer global pointed to. The canonical
   * slugs are privacy-policy, cookie-policy, grievance-redressal.
   *
   * Delete the legacy duplicates ONLY when they still hold the original
   * placeholder content. If an admin has intentionally created a page at
   * one of those short slugs with real content, leave it alone — they
   * may have a non-legal use for it. */
  const LEGACY_SLUGS = ['privacy', 'cookies', 'grievance']
  for (const legacySlug of LEGACY_SLUGS) {
    try {
      const found = await payload.find({
        collection: 'pages',
        where: { slug: { equals: legacySlug } },
        limit: 1,
        depth: 0,
      })
      if (found.totalDocs === 0) continue
      const doc = found.docs[0] as unknown as { id: string | number; layout?: unknown }
      if (!isLegacyPlaceholder(doc)) {
        logger.info(
          { slug: legacySlug, id: doc.id },
          'Legacy-slug page exists with non-placeholder content; leaving intact.',
        )
        continue
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (payload as any).delete({
        collection: 'pages',
        id: doc.id,
      })
      logger.info(
        { slug: legacySlug, id: doc.id },
        'Legacy-slug placeholder page deleted.',
      )
    } catch (err) {
      logger.warn(
        { err, slug: legacySlug },
        'Legacy-slug page cleanup skipped.',
      )
    }
  }

  /* ───────────── Footer legal-link URL migration ─────────────
   * The Footer global shipped with legacy short URLs (/privacy, /cookies,
   * /grievance). Canonical Page slugs are /privacy-policy, /cookie-policy,
   * /grievance-redressal. Rewrite any legacy URLs in-place so the footer
   * stops sending visitors to legacy duplicates. /terms and /disclaimers
   * were already canonical. */
  const LEGACY_URL_MAP: Record<string, string> = {
    '/privacy': '/privacy-policy',
    '/cookies': '/cookie-policy',
    '/grievance': '/grievance-redressal',
  }
  try {
    const footer = (await payload.findGlobal({ slug: 'footer' })) as {
      legalLinks?: Array<{ id?: string | number; label?: string; url?: string }>
    }
    const links = Array.isArray(footer.legalLinks) ? footer.legalLinks : []
    let migratedCount = 0
    const next = links.map((l) => {
      const newUrl = l.url ? LEGACY_URL_MAP[l.url] : undefined
      if (newUrl) {
        migratedCount++
        return { ...l, url: newUrl }
      }
      return l
    })
    if (migratedCount > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (payload as any).updateGlobal({
        slug: 'footer',
        data: { legalLinks: next },
      })
      logger.info(
        { migrated: migratedCount, total: links.length },
        'Footer legalLinks: legacy URLs migrated to canonical Page slugs.',
      )
    } else {
      logger.info('Footer legalLinks already canonical; no migration needed.')
    }
  } catch (err) {
    logger.warn({ err }, 'Footer legalLinks migration skipped (global not found or update failed).')
  }

  // Page templates — drafts admin can duplicate from /admin/collections/pages.
  const heroBlock = (headline: string, subheadline: string): Block => ({
    blockType: 'hero',
    headline,
    subheadline,
    backgroundOverlay: 'gradient_dark',
    alignment: 'left',
    ctaPrimary: { enabled: true, label: 'Enquire Now', link: '/enquire' },
    showStats: false,
  })

  const ctaBlock = (headline: string, sub: string): Block => ({
    blockType: 'cta-banner',
    headline,
    subheadline: sub,
    textColor: 'light',
    alignment: 'center',
    ctaPrimary: {
      enabled: true,
      label: 'Enquire Now',
      link: '/enquire',
      style: 'solid',
    },
  })

  const textBlock = (paragraphs: string[]): Block => ({
    blockType: 'text-block',
    content: lexicalParagraphs(paragraphs),
    width: 'medium',
    alignment: 'left',
  })

  const twoCol = (left: string[], right: string[]): Block => ({
    blockType: 'two-column',
    leftContent: { type: 'text', text: lexicalParagraphs(left) },
    rightContent: { type: 'text', text: lexicalParagraphs(right) },
    columnRatio: '50_50',
    verticalAlignment: 'top',
  })

  const statsCounters = (
    headline: string,
    stats: Array<{ value: string; suffix?: string; label: string }>,
  ): Block => ({
    blockType: 'stats-counters',
    headline,
    stats,
    layout: 'grid_3',
    animate: true,
  })

  const templates: Array<{
    slug: string
    title: string
    layout: Block[]
  }> = [
    {
      slug: 'template-landing-page',
      title: '[TEMPLATE] Landing Page',
      layout: [
        heroBlock(
          'Headline for this landing page',
          'A short, benefit-focused subheadline goes here.',
        ),
        statsCounters('At a glance', [
          { value: '50', suffix: '+', label: 'Stat one' },
          { value: '20', suffix: '+', label: 'Stat two' },
          { value: '10', suffix: '+', label: 'Stat three' },
        ]),
        twoCol(
          ['Why this matters — short headline.', 'Two or three lines explaining the value.'],
          ['Replace this column with content or an image block.'],
        ),
        ctaBlock("Ready to talk?", "Tell us what you're looking for."),
        {
          blockType: 'faq-accordion',
          headline: 'Frequently Asked Questions',
          source: 'from_collection',
          allowMultipleOpen: false,
          defaultOpen: 0,
        },
      ],
    },
    {
      slug: 'template-about-us',
      title: '[TEMPLATE] About Us',
      layout: [
        heroBlock('About us', 'A one-line statement of who we are.'),
        twoCol(
          ['Our story', 'Two or three lines covering when you started, why, who you serve.'],
          ['Replace this column with a photo (use the image option on the two-column block).'],
        ),
        statsCounters('By the numbers', [
          { value: '20', suffix: '+', label: 'Years' },
          { value: '500', suffix: '+', label: 'Clients' },
          { value: '2', label: 'Principal partners' },
        ]),
        twoCol(
          ['Our values', '• Honest, jargon-free advice.\n• Information first, transactions second.\n• Education before recommendation.'],
          ['Our approach', '• Understand your goals.\n• Map the options.\n• Document the rationale.'],
        ),
        {
          blockType: 'testimonials',
          headline: 'What our investors say',
          testimonials: [
            {
              quote: 'Replace this with a real, attributable quote before publishing.',
              authorName: 'Investor name',
              authorTitle: 'Designation, City',
              rating: 5,
            },
          ],
          layout: 'carousel',
        },
        ctaBlock('Want to chat?', 'Drop us a line and we will get back the same day.'),
      ],
    },
    {
      slug: 'template-product-detail-marketing',
      title: '[TEMPLATE] Product Detail (Marketing)',
      layout: [
        heroBlock('Product name', 'A one-line pitch for this product.'),
        twoCol(
          ['What it is', 'Three or four lines describing the product in plain English.'],
          ['Who it suits', 'Three or four lines covering the ideal investor and risk tolerance.'],
        ),
        statsCounters('Quick facts', [
          { value: '—', label: 'Indicative yield' },
          { value: '—', label: 'Tenure' },
          { value: '—', label: 'Min ticket' },
        ]),
        {
          blockType: 'comparison-table',
          headline: 'How it compares',
          rows: [
            {
              rowLabel: 'Indicative yield',
              values: [
                { columnLabel: 'This product', cellValue: 'Indicative —' },
                { columnLabel: 'Alternative', cellValue: 'Indicative —' },
              ],
            },
          ],
        },
        {
          blockType: 'faq-accordion',
          headline: 'Frequently asked',
          source: 'manual',
          manualFAQs: [
            {
              question: 'Replace with a real question.',
              answer: lexicalParagraphs(['Replace with a real answer.']),
            },
          ],
          allowMultipleOpen: false,
          defaultOpen: 0,
        },
        ctaBlock('Interested?', 'Tell us a bit about your situation and we will share what fits.'),
      ],
    },
    {
      slug: 'template-long-form-article',
      title: '[TEMPLATE] Long-form Article',
      layout: [
        heroBlock('Article title', 'A one-line teaser or deck for the article.'),
        textBlock([
          'Opening paragraph — set up the problem or topic in two or three sentences.',
          'Second paragraph — context. What changed, why it matters, who is affected.',
          'Third paragraph — the core insight or argument.',
        ]),
        textBlock([
          'Section heading (use formatting in the rich-text editor).',
          'Two or three supporting paragraphs.',
          'A concrete example helps here — replace with one that fits.',
        ]),
        textBlock([
          'Closing section — what the reader should take away.',
          'Optional: a practical next step they can take.',
        ]),
        ctaBlock('Want to discuss?', 'Reply with questions or share your situation.'),
      ],
    },
    {
      slug: 'template-simple-cta-page',
      title: '[TEMPLATE] Simple CTA Page',
      layout: [
        heroBlock(
          'A single-purpose page headline',
          'One line of supporting copy that explains what the action is.',
        ),
        ctaBlock('Ready when you are', 'Tell us what you need.'),
      ],
    },
  ]

  for (const tpl of templates) {
    const existing = await payload.find({
      collection: 'pages',
      where: { slug: { equals: tpl.slug } },
      limit: 1,
    })
    if (existing.totalDocs > 0) {
      logger.info({ slug: tpl.slug }, 'Template already exists, skipping.')
      continue
    }
    const created = await create({
      collection: 'pages',
      data: {
        title: tpl.title,
        slug: tpl.slug,
        status: 'draft',
        layout: tpl.layout,
      },
    })
    logger.info({ slug: tpl.slug, id: created.id }, 'Template seeded as draft.')
  }

  logger.info(
    { pages: pages.length, templates: templates.length },
    'Pages seed complete.',
  )
  process.exit(0)
}

seedPages().catch((err) => {
  logger.error({ err }, 'Pages seed failed.')
  process.exit(1)
})
