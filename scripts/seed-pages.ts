import 'dotenv/config'
import { getPayload } from 'payload'

import { lexicalParagraphs } from '../globals/_lexical'
import config from '../payload.config'
import { logger } from '../lib/logger'

type Block = Record<string, unknown> & { blockType: string }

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

const placeholderLegalCopy = (kind: string): Block => ({
  blockType: 'text-block',
  content: lexicalParagraphs([
    `${kind} — placeholder.`,
    'This page is a placeholder. Replace with finalized legal copy from your lawyer before launch.',
    'Until then, this text exists only to ensure the page route resolves and the layout renders.',
  ]),
  width: 'medium',
  alignment: 'left',
})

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
            'Satyakii Finadvisors LLP — Authorised Person of SMC Global and Prudent Corporate. Browse listed offerings and enquire to transact offline.',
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
            'We are registered as an Authorised Person under both SMC Global Securities and Prudent Corporate Advisory Services.',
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
    { slug: 'disclaimers', title: 'Disclaimers', layout: [placeholderLegalCopy('Disclaimers')] },
    { slug: 'privacy-policy', title: 'Privacy Policy', layout: [placeholderLegalCopy('Privacy Policy')] },
    { slug: 'terms', title: 'Terms of Service', layout: [placeholderLegalCopy('Terms of Service')] },
    { slug: 'cookie-policy', title: 'Cookie Policy', layout: [placeholderLegalCopy('Cookie Policy')] },
    { slug: 'grievance-redressal', title: 'Grievance Redressal', layout: [placeholderLegalCopy('Grievance Redressal')] },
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
        layout: page.layout,
      },
    })
    logger.info(
      { slug: page.slug, id: created.id },
      'Page seeded.',
    )
  }

  logger.info({ count: pages.length }, 'Pages seed complete.')
  process.exit(0)
}

seedPages().catch((err) => {
  logger.error({ err }, 'Pages seed failed.')
  process.exit(1)
})
