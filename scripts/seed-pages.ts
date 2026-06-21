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
    {
      slug: 'mutual-funds',
      title: 'Mutual Funds',
      layout: [
        {
          blockType: 'hero',
          headline: 'Mutual Funds with Satyakii',
          subheadline:
            'We help you choose mutual fund schemes from leading AMCs for SIP and lumpsum investing. Personalised guidance for first-time investors and seasoned portfolios.',
          backgroundOverlay: 'gradient_dark',
          alignment: 'left',
          ctaPrimary: { enabled: true, label: 'Enquire Now', link: '/enquire?type=mutual_fund' },
          showStats: false,
        },
        {
          blockType: 'two-column',
          leftContent: {
            type: 'text',
            text: lexicalParagraphs([
              'Why work with us for mutual funds:',
              '• Direct plans wherever available — lower expense ratios than regular plans.',
              '• Schemes from 25+ AMCs covering equity, hybrid, and debt categories.',
              '• Goal-aligned advice. We do not chase commissions; we chase fit.',
              '• Offline transaction support through our partner platform — no app to learn.',
            ]),
          },
          rightContent: { type: 'text', text: lexicalParagraphs([
            'Past performance is historical and not indicative of future returns. Mutual fund investments are subject to market risks. Read all scheme-related documents carefully before investing.',
          ]) },
          columnRatio: '60_40',
          verticalAlignment: 'top',
        },
        {
          blockType: 'stats-counters',
          headline: 'At a glance',
          stats: [
            { value: '200', suffix: '+', label: 'Schemes covered' },
            { value: '25', suffix: '+', label: 'AMCs' },
            { value: 'Direct', label: 'Plans available' },
          ],
          layout: 'grid_3',
          animate: true,
        },
        {
          blockType: 'cta-banner',
          headline: 'Have a goal in mind?',
          subheadline: "Tell us about it and we'll suggest a fit.",
          textColor: 'light',
          alignment: 'center',
          ctaPrimary: {
            enabled: true,
            label: 'Enquire Now',
            link: '/enquire?type=mutual_fund',
            style: 'solid',
          },
        },
      ],
    },
    {
      slug: 'pre-ipo',
      title: 'Pre-IPO Equity',
      layout: [
        {
          blockType: 'hero',
          headline: 'Pre-IPO Equity',
          subheadline: 'Late-stage private equity access for accredited investors.',
          backgroundOverlay: 'gradient_dark',
          alignment: 'left',
          ctaPrimary: { enabled: true, label: 'Enquire Now', link: '/enquire?type=other_product' },
          showStats: false,
        },
        {
          blockType: 'two-column',
          leftContent: {
            type: 'text',
            text: lexicalParagraphs([
              'What pre-IPO investing means:',
              'You buy equity in a company that is privately held but expected to list publicly within 6–24 months (sometimes longer). The deal flow typically comes via brokers, ESOP secondaries, or private placements.',
              'The thesis is that listing creates a price discovery event that may unlock value above the entry valuation. The reality is that listings can be delayed, valuations can be cut, and liquidity until then is essentially zero.',
            ]),
          },
          rightContent: { type: 'text', text: lexicalParagraphs(['']) },
          columnRatio: '60_40',
          verticalAlignment: 'top',
        },
        {
          blockType: 'text-block',
          content: lexicalParagraphs([
            'Important — pre-IPO is high-risk:',
            'High ticket size — typically ₹25 Lakh and above per opportunity.',
            'Illiquid until a listing event; expect 6–24 months lock-up, sometimes longer.',
            'Valuations are private and indicative; mark-to-market is not standardized.',
            'Suitable only for investors with capacity to absorb a full loss of capital. Treat any indicative IRR or "expected return" claim with skepticism — pre-IPO is closer to venture capital than to listed equity.',
          ]),
          width: 'medium',
          alignment: 'left',
        },
        {
          blockType: 'cta-banner',
          headline: 'Discuss a pre-IPO opportunity',
          subheadline: 'Share your accreditation context and we will share what we have.',
          textColor: 'light',
          alignment: 'center',
          ctaPrimary: {
            enabled: true,
            label: 'Enquire Now',
            link: '/enquire?type=other_product',
            style: 'solid',
          },
        },
      ],
    },
    {
      slug: 'more-products',
      title: 'Other Products',
      layout: [
        {
          blockType: 'hero',
          headline: 'Other Products We Offer',
          subheadline:
            'Beyond bonds and mutual funds, we help with the rest of your financial life.',
          backgroundOverlay: 'gradient_dark',
          alignment: 'left',
          ctaPrimary: { enabled: true, label: 'Enquire Now', link: '/enquire?type=other_product' },
          showStats: false,
        },
        {
          blockType: 'two-column',
          leftContent: {
            type: 'text',
            text: lexicalParagraphs([
              'Fixed Deposits',
              'Curated FDs from leading banks and NBFCs. Indicative rates and DICGC coverage explained clearly before you commit.',
            ]),
          },
          rightContent: {
            type: 'text',
            text: lexicalParagraphs([
              'Insurance',
              'Term life, health, and general insurance from partner insurers. We help you compare structure, exclusions, and claim records before choosing.',
            ]),
          },
          columnRatio: '50_50',
          verticalAlignment: 'top',
        },
        {
          blockType: 'two-column',
          leftContent: {
            type: 'text',
            text: lexicalParagraphs([
              'Loans',
              'Home, mortgage, and business loans through partner lenders. Indicative rates only — final terms always at the lender\'s discretion.',
            ]),
          },
          rightContent: {
            type: 'text',
            text: lexicalParagraphs([
              'Estate Planning',
              'Succession structuring, wills, and trust setups with empanelled advisors. A future-self gift, especially for HNI portfolios.',
            ]),
          },
          columnRatio: '50_50',
          verticalAlignment: 'top',
        },
        {
          blockType: 'cta-banner',
          headline: 'Not sure which fits?',
          subheadline: 'Share a quick note about what you need.',
          textColor: 'light',
          alignment: 'center',
          ctaPrimary: {
            enabled: true,
            label: 'Enquire Now',
            link: '/enquire?type=other_product',
            style: 'solid',
          },
        },
      ],
    },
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
