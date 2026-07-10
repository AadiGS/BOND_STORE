/**
 * Long-form marketing page content for Mutual Funds and Other Products.
 *
 * Both pages render via the page-builder layout system (text-block + hero +
 * two-column + cta-banner + faq-accordion). The TextBlock content uses
 * `lexicalDoc` so H2 / H3 headings appear as semantic landmarks and the
 * Phase 10 ToC extractor can pick them up if surfaced.
 *
 * HR enforcement throughout this file:
 *   - HR1: no "guaranteed" / "100% safe" / "risk-free" / "best returns"
 *   - HR2: every CTA is "Enquire Now"
 *   - HR3: every numeric value, rate, return, or tax percentage carries an
 *     "indicative" or "subject to change" caveat.
 *   - "Mutual Funds Sahi Hai" referenced as AMFI's external campaign — not
 *     adopted as a Satyakii claim.
 */

import { lexicalDoc, lexicalParagraphs } from '../globals/_lexical'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Block = Record<string, any> & { blockType: string }

export type MarketingPageDef = {
  slug: string
  title: string
  metaTitle: string
  metaDescription: string
  adminNote: string
  layout: Block[]
}

const ADMIN_NOTE_MF =
  'NOT RENDERED ON THE PUBLIC SITE. As of Phase 15, /mutual-funds is rendered by the custom-coded component components/marketing/MutualFundsPage.tsx — this Page record is preserved for reference but no longer drives the route. To change copy, contact the developer (Aadi).'

const ADMIN_NOTE_OP =
  'NOT RENDERED ON THE PUBLIC SITE. As of Phase 15, /products is rendered by the custom-coded component components/marketing/OtherProductsPage.tsx — this Page record is preserved for reference but no longer drives the route. To change copy, contact the developer (Aadi).'

/* ───────────────────────── Mutual Funds page ───────────────────────── */

const mfLayout: Block[] = [
  // 1. Hero
  {
    blockType: 'hero',
    headline: 'Mutual Funds, simplified',
    subheadline:
      'What “Mutual Funds Sahi Hai” actually means in practice, and how we help you navigate it.',
    backgroundOverlay: 'gradient_dark',
    alignment: 'left',
    ctaPrimary: {
      enabled: true,
      label: 'Enquire Now',
      link: '/enquire?type=mutual_fund',
    },
    showStats: false,
  },

  // 2. What are mutual funds?
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'What are mutual funds?' },
      {
        type: 'p',
        text: 'A mutual fund is a pooled investment vehicle where money from many investors is collected and invested by a professional fund manager into a diversified portfolio of securities — stocks, bonds, money-market instruments, or a mix. You own units of the fund proportional to your investment.',
      },
      {
        type: 'p',
        text: 'The value of each unit, called the Net Asset Value (NAV), changes daily based on the market prices of the underlying holdings and the daily expenses of running the scheme. Mutual funds in India are regulated by the Securities and Exchange Board of India (SEBI). Schemes publish their NAV every business day, file half-yearly portfolios, and follow standardised disclosure norms governing risk labelling, expense ratios, scheme information documents, and key information memoranda. The “Mutual Funds Sahi Hai” investor awareness campaign run by AMFI exists to help retail investors understand these basics — but the slogan is an awareness message, not a guarantee of outcomes.',
      },
    ]),
  },

  // 3. Why people invest in mutual funds (two-column)
  {
    blockType: 'two-column',
    columnRatio: '50_50',
    verticalAlignment: 'top',
    leftContent: {
      type: 'text',
      text: lexicalDoc([
        { type: 'h2', text: 'Why people invest in mutual funds' },
        {
          type: 'p',
          text: 'Building a personally-managed portfolio of fifty stocks, twenty bonds, and a money-market sleeve is something almost no retail investor has the time, capital, or expertise to do directly. Mutual funds compress that work into a single regulated wrapper: you decide the category and the amount, and a fund manager and their team do the security selection and rebalancing within a stated mandate.',
        },
        {
          type: 'p',
          text: 'Mutual funds are subject to market risk. Returns are not assured. NAVs can fall as well as rise.',
        },
      ]),
    },
    rightContent: {
      type: 'text',
      text: lexicalDoc([
        { type: 'h3', text: 'What you get' },
        { type: 'p', text: '• Professional management by an SEBI-licensed fund manager and research team.' },
        { type: 'p', text: '• Diversification across dozens or hundreds of securities you could not easily assemble yourself.' },
        { type: 'p', text: '• Affordable entry — SIPs start from ₹500 per month at most AMCs (indicative; varies by AMC).' },
        { type: 'p', text: '• Liquidity — open-ended schemes are typically redeemable within 1–3 working days (indicative; depends on scheme type and cut-off times).' },
        { type: 'p', text: '• Tax efficiency for long-term equity holders, with specified concessional rates that are themselves subject to change.' },
        { type: 'p', text: '• Regulatory oversight under SEBI, AMFI codes of conduct, and the trustee model.' },
      ]),
    },
  },

  // 4. Types of mutual funds
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Types of mutual funds' },
      {
        type: 'p',
        text: 'SEBI categorises open-ended schemes so investors can compare like with like. The major buckets are equity, debt, hybrid, solution-oriented, and index / ETF.',
      },

      { type: 'h3', text: 'Equity funds' },
      {
        type: 'p',
        text: 'Large-cap funds focus on the top 100 listed companies by market capitalisation; volatility and return potential sit at the lower end of the equity range. Mid-cap (ranks 101–250) and small-cap (251+) carry higher volatility with higher long-term return potential. Flexi-cap and multi-cap span across the capitalisation curve at the manager’s discretion within SEBI’s mandate. ELSS funds offer Section 80C tax deduction on investments up to ₹1.5 lakh per financial year with a three-year statutory lock-in (indicative; subject to current Finance Act). Sectoral and thematic funds concentrate in a single industry or theme and carry the highest concentration risk.',
      },

      { type: 'h3', text: 'Debt funds' },
      {
        type: 'p',
        text: 'Liquid and overnight funds invest in money-market instruments of very short residual maturity and are used as substitutes for savings or short-term parking. Ultra-short and short-duration funds extend the duration mildly for slightly higher indicative yields. Medium and long-duration funds carry more interest-rate sensitivity and are appropriate when an investor has a directional view on rates. Gilt funds invest only in central or state government securities (lower credit risk, full interest-rate risk). Credit-risk funds hold lower-rated paper to chase higher indicative yields and carry meaningful default risk. Dynamic bond funds shift duration based on the manager’s rate view.',
      },

      { type: 'h3', text: 'Hybrid funds' },
      {
        type: 'p',
        text: 'Aggressive hybrid funds hold 65–80% equity (taxed as equity). Conservative hybrid funds hold 10–25% equity (taxed as debt). Balanced advantage / dynamic asset allocation funds adjust the equity / debt split using a model. Multi-asset allocation funds include a third asset class — typically gold — at minimum 10% allocation to each. These are designed to soften drawdowns relative to pure equity over full cycles, not to eliminate them.',
      },

      { type: 'h3', text: 'Solution-oriented funds' },
      {
        type: 'p',
        text: 'Retirement funds and children-education funds carry a five-year lock-in or lock-in until the relevant life event, whichever is earlier. They aim to align investor behaviour with the goal but operate inside the same equity or hybrid mandates as their open-ended siblings.',
      },

      { type: 'h3', text: 'Index funds and ETFs' },
      {
        type: 'p',
        text: 'Passive funds track an index (Nifty 50, Nifty 500, Sensex, Nifty Next 50, sector indices) at a low expense ratio — often 0.10–0.30% (indicative) versus 1.0–2.0% (indicative) on actively-managed funds. Index funds transact at NAV; ETFs trade on the exchange like shares and need a demat account.',
      },

      {
        type: 'p',
        text: 'Each category carries different risk and return characteristics. Past performance is not indicative of future returns. Indicative category averages and detailed scheme metrics are available on our product detail pages and via our calculators.',
      },
    ]),
  },

  // 5. Ways to invest
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Ways to invest in mutual funds' },

      { type: 'h3', text: 'Lumpsum' },
      {
        type: 'p',
        text: 'A one-time investment of a specified amount. Useful when you have a windfall — bonus, inheritance, asset sale proceeds — or when you are deploying after a meaningful market drawdown. The downside is concentrated market-timing risk: the entire amount is exposed to whatever the market does the next day.',
      },

      { type: 'h3', text: 'Systematic Investment Plan (SIP)' },
      {
        type: 'p',
        text: 'A fixed amount invested at regular intervals, monthly being the most common. The discipline removes the timing decision and rupee-cost-averaging smooths the entry price across market cycles. The minimum is ₹500 per month at most AMCs (indicative; some schemes accept ₹100, some require more). SIPs can be paused, modified, or stopped at any time.',
      },

      { type: 'h3', text: 'Step-up SIP' },
      {
        type: 'p',
        text: 'An SIP that automatically increases by a chosen percentage or absolute amount at chosen intervals — most commonly 10% per year. The intent is to keep your investment pace ahead of salary growth and inflation without revisiting the SIP form every twelve months.',
      },

      { type: 'h3', text: 'Systematic Withdrawal Plan (SWP)' },
      {
        type: 'p',
        text: 'The reverse of an SIP — a regular fixed withdrawal from your accumulated mutual fund corpus. Frequently used by retirees to convert a lumpsum into a monthly income stream. The withdrawal amount and the residual capital are both subject to NAV movements; running an SWP through a steep equity drawdown can deplete principal faster than planned.',
      },

      { type: 'h3', text: 'Systematic Transfer Plan (STP)' },
      {
        type: 'p',
        text: 'An automated transfer from one scheme to another within the same AMC, typically from a liquid or arbitrage fund into an equity fund over 6–12 months. This is the standard way to deploy a large lumpsum into equity without taking the full market-timing risk on day one.',
      },

      { type: 'h3', text: 'Switch and redemption' },
      {
        type: 'p',
        text: 'Within an AMC you can switch between schemes; you can also redeem out of the fund family entirely. Both can attract exit loads (typically 1% if redeemed within 12 months on equity funds — indicative, scheme-specific) and short-term capital-gains tax.',
      },
    ]),
  },

  // 6. Tax treatment
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'How mutual funds are taxed' },
      {
        type: 'p',
        text: 'The figures below are illustrative as of the current Finance Act and are themselves indicative — tax rates, thresholds, holding-period definitions, and indexation rules change. Consult a qualified tax adviser for your specific situation. We do not provide tax advice.',
      },

      { type: 'h3', text: 'Equity-oriented schemes (≥ 65% equity)' },
      {
        type: 'p',
        text: 'Short-term capital gains (held under 12 months) are currently taxed at 15% (indicative rate, subject to change). Long-term capital gains (held 12 months or more) are exempt up to ₹1 lakh per financial year; the excess is taxed at 10% without indexation (indicative). Dividends received are taxable at slab rate in the hands of the investor.',
      },

      { type: 'h3', text: 'Debt-oriented schemes' },
      {
        type: 'p',
        text: 'For investments made on or after 1 April 2023, capital gains are taxed entirely at the investor’s applicable slab rate, irrespective of holding period — there is no separate LTCG concession and no indexation benefit for these units (indicative; check the Finance Act in force at the time of redemption).',
      },

      { type: 'h3', text: 'Hybrid schemes' },
      {
        type: 'p',
        text: 'Tax treatment depends on the equity allocation. Aggressive hybrids that maintain ≥ 65% equity are taxed as equity. Conservative hybrids and balanced advantage variants that drop below the threshold are taxed as debt.',
      },

      { type: 'h3', text: 'ELSS' },
      {
        type: 'p',
        text: 'Investments of up to ₹1.5 lakh per financial year qualify for deduction under Section 80C, subject to the three-year statutory lock-in on each instalment (indicative; Section 80C limit and eligibility are subject to current law).',
      },

      { type: 'h3', text: 'SWP and STP' },
      {
        type: 'p',
        text: 'Each withdrawal in an SWP and each transfer leg of an STP is treated as a redemption for tax purposes — capital gains are computed on the units redeemed. Plan the cadence and the source scheme thoughtfully.',
      },

      {
        type: 'p',
        text: 'Tax rates and rules change. Consult a qualified tax advisor for your specific situation. We do not provide tax advice.',
      },
    ]),
  },

  // 7. Risks
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Risks you should know' },
      {
        type: 'p',
        text: 'Market risk — NAVs can fall as well as rise. Equity drawdowns of 30–40% from peak are not unusual across a multi-decade horizon.',
      },
      {
        type: 'p',
        text: 'Interest-rate risk — the NAV of debt schemes, especially medium and long-duration ones, can fall sharply when interest rates rise. Even a high-quality gilt fund is exposed.',
      },
      {
        type: 'p',
        text: 'Credit risk — debt funds holding lower-rated paper, particularly the “credit risk fund” category, are exposed to default and downgrade events that can produce abrupt NAV falls.',
      },
      {
        type: 'p',
        text: 'Liquidity risk — thematic, sectoral, and small-cap schemes can experience days when meaningful redemptions are difficult to honour at fair value without selling underlying positions at a discount.',
      },
      {
        type: 'p',
        text: 'Exit-load risk — early redemption typically attracts an exit load (commonly 1% within 12 months on equity, indicative).',
      },
      {
        type: 'p',
        text: 'No category of mutual fund offers assured returns, including those marketed as “low risk”. The risk-o-meter on every scheme is a starting point, not a substitute for understanding the holdings.',
      },
      {
        type: 'p',
        text: 'Mutual fund investments are subject to market risks. Read all scheme-related documents carefully before investing.',
      },
    ]),
  },

  // 8. Why work with us (two-column)
  {
    blockType: 'two-column',
    columnRatio: '50_50',
    verticalAlignment: 'top',
    leftContent: {
      type: 'text',
      text: lexicalDoc([
        { type: 'h2', text: 'Why work with us for mutual funds' },
        {
          type: 'p',
          text: 'Two decades in markets gives us pattern recognition that does not come from a screening tool. We have seen funds that looked excellent in a bull run lose 40% of their AUM in the cycle that followed. We weigh long-term consistency more heavily than recent ranking.',
        },
        {
          type: 'p',
          text: 'As a registered sub-broker of Prudent Corporate Advisory Services and a referral partner for SMC Global Securities and Kedia Capital, we have access to multiple AMC product lineups including Direct Plans where available, so we can suggest fits without being captive to a single distributor’s shelf.',
        },
      ]),
    },
    rightContent: {
      type: 'text',
      text: lexicalDoc([
        { type: 'h3', text: 'Goal first, then product' },
        {
          type: 'p',
          text: 'We start with the goal — retirement corpus, child’s education fund, monthly income stream, or tax-saving allocation — and reverse-engineer the right combination of schemes and SIP amounts to reach it within your stated horizon and risk tolerance.',
        },
        { type: 'h3', text: 'A senior person on the call' },
        {
          type: 'p',
          text: 'You speak to Saaransh or a senior team member directly, not a tele-sales script. That matters on the first call and it matters even more two years in when you want to add an SIP, redeem a chunk, or rebalance after a life event.',
        },
      ]),
    },
  },

  // 9. How we work with you
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'How we work with you' },
      {
        type: 'p',
        text: '1. You enquire through the form, a call, or WhatsApp. There is no obligation and no auto-enrolment.',
      },
      {
        type: 'p',
        text: '2. We schedule a brief call to understand your goal, your investment horizon, your risk tolerance in plain language, and the existing portfolio you are starting from.',
      },
      {
        type: 'p',
        text: '3. We share a fund recommendation note in writing, with our reasoning and the underlying scheme documents linked. All return numbers are indicative.',
      },
      {
        type: 'p',
        text: '4. You decide. Transactions happen offline through SMC Global or Prudent Corporate channels, depending on the recommendation. We never collect transaction money on this site.',
      },
      {
        type: 'p',
        text: '5. We stay in touch on a quarterly cadence for review, and at any point you want to add, redeem, switch, or rebalance.',
      },
    ]),
  },

  // 10. FAQ accordion
  {
    blockType: 'faq-accordion',
    headline: 'Frequently asked questions',
    source: 'manual',
    manualFAQs: [
      {
        question: 'What is the minimum investment for an SIP?',
        answer: lexicalParagraphs([
          'Most funds accept ₹500 per month for SIPs (indicative; varies by AMC). Some accept ₹100. Lumpsum minimums are usually in the ₹1,000–5,000 range.',
        ]),
      },
      {
        question: 'Direct plans vs Regular plans — which should I choose?',
        answer: lexicalParagraphs([
          'Direct plans have lower expense ratios because the distributor commission is removed. Regular plans bundle that commission, which compounds over long horizons. Both plans hold the same underlying portfolio managed by the same fund manager. We can advise you on either depending on the level of ongoing guidance you want.',
        ]),
      },
      {
        question: 'How long does redemption take?',
        answer: lexicalParagraphs([
          'Liquid funds typically settle by T+1 working day. Equity funds settle T+2 to T+3. Debt funds settle T+1 to T+3. (All indicative; actual timing depends on AMC cut-off times and the specific scheme.)',
        ]),
      },
      {
        question: 'Will you advise on rebalancing my existing portfolio?',
        answer: lexicalParagraphs([
          'Yes. We can review your current holdings across AMCs and suggest changes based on your evolving goals, your tax position, and prevailing market context. The review is part of our service, not a separate engagement.',
        ]),
      },
      {
        question: 'How are you compensated?',
        answer: lexicalParagraphs([
          'We earn brokerage from SMC Global Securities or Prudent Corporate Advisory Services based on the products you transact through them. Our compensation does not vary by which specific fund you choose. Detailed compensation disclosures are available in writing on request.',
        ]),
      },
    ],
  },

  // 11. Closing CTA
  {
    blockType: 'cta-banner',
    headline: 'Have a goal in mind?',
    subheadline: 'Let’s translate it into a fund plan that fits.',
    textColor: 'light',
    alignment: 'center',
    ctaPrimary: {
      enabled: true,
      label: 'Enquire Now',
      link: '/enquire?type=mutual_fund',
      style: 'solid',
    },
  },
]

/* ───────────────────────── Other Products page ───────────────────────── */

const opLayout: Block[] = [
  // 1. Hero
  {
    blockType: 'hero',
    headline: 'Beyond bonds: the rest of the portfolio',
    subheadline:
      'Fixed deposits, pre-IPO opportunities, insurance, and estate planning — with the same indicative-pricing discipline we apply to bonds.',
    backgroundOverlay: 'gradient_dark',
    alignment: 'left',
    ctaPrimary: {
      enabled: true,
      label: 'Enquire Now',
      link: '/enquire?type=other_product',
    },
    showStats: false,
  },

  // 2. Why diversify beyond bonds
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Why diversify beyond bonds?' },
      {
        type: 'p',
        text: 'Bonds anchor a portfolio. They give predictable cashflow, defined maturity, and a place to park capital when equities feel stretched. But financial life is more than bonds. You need a tax-saving instrument here, a liquidity buffer there, insurance covering specific personal and family risks, and a plan for what happens to all of it after you. We bring the same disciplined, indicative-pricing approach to these other building blocks — same language about risk, same refusal to quote returns as “guaranteed” when they are not.',
      },
    ]),
  },

  // 3. Fixed Deposits
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Fixed Deposits (FDs)' },

      { type: 'h3', text: 'What they are' },
      {
        type: 'p',
        text: 'Term deposits with banks or non-banking financial companies (NBFCs). A fixed interest rate is contracted upfront for a fixed tenure ranging from seven days to ten years. Returns are paid by the depositary institution and are subject to that institution’s solvency — not to any indicative-market revaluation.',
      },

      { type: 'h3', text: 'Why people choose FDs' },
      {
        type: 'p',
        text: 'Predictable returns, principal protection up to ₹5 lakh per depositor per bank under the Deposit Insurance and Credit Guarantee Corporation (DICGC) scheme for scheduled commercial banks (indicative; subject to change by regulators), simple to understand, available at flexible tenures, and a long history of being the default Indian savings instrument. Senior citizens often receive an additional 0.25–0.50% (indicative; varies by institution).',
      },

      { type: 'h3', text: 'What to watch for' },
      {
        type: 'p',
        text: 'Headline rates vary significantly across banks and NBFCs, and so does the credit profile. The highest indicative rate on the screen is not always the best risk-adjusted choice. Premature withdrawal typically attracts a penalty in the order of 0.50–1.0% on the contracted rate (indicative; institution-specific). NBFC FDs are not covered by DICGC; carefully review the issuer’s credit rating and history before allocating sizeable amounts.',
      },

      { type: 'h3', text: 'How we help' },
      {
        type: 'p',
        text: 'We track indicative rates across our partner banks and NBFCs — rates change weekly — and recommend the structure that fits your liquidity needs, your tax bracket, and your tolerance for issuer-specific credit risk. Where a sweep arrangement with your savings account is suitable, we walk through that too.',
      },
    ]),
  },

  // 4. Pre-IPO equity
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Pre-IPO equity' },

      { type: 'h3', text: 'What it is' },
      {
        type: 'p',
        text: 'Equity in private companies that have not yet listed on the stock exchanges. Investors acquire shares before the company’s Initial Public Offering, potentially at a lower valuation than the eventual IPO price. The deal flow typically comes via brokers, ESOP secondaries, or private placements arranged by the company itself.',
      },

      { type: 'h3', text: 'Why investors are interested' },
      {
        type: 'p',
        text: 'Possibility — not a promise — of capital appreciation if the company IPOs at a higher valuation. Access to late-stage growth companies before public markets have priced them. Differentiated allocation in a portfolio that already covers listed equities and fixed income.',
      },

      { type: 'h3', text: 'What you should understand before considering pre-IPO' },
      {
        type: 'p',
        text: 'High minimum ticket sizes — typically ₹5 lakh to ₹25 lakh and above per opportunity (indicative; deal-specific). Long, illiquid holding periods: lock-up from the purchase date until 6–12 months after listing is common, and if the IPO never happens, there is no easy exit.',
      },
      {
        type: 'p',
        text: 'Valuation risk: private-market valuations can differ materially from public-market valuations on the listing day. The IPO may price below your entry — and in that case the loss is real, not “on paper”. Limited disclosure: private companies are governed by lighter disclosure norms than listed peers, so the information you can verify is narrower.',
      },
      {
        type: 'p',
        text: 'Liquidity risk: pre-IPO shares cannot be sold like listed stocks. Secondary markets exist but with wide spreads and irregular volumes. Regulatory and business risk: the company may face changes in its business, leadership, or regulatory environment that delay or cancel listing plans altogether.',
      },
      {
        type: 'p',
        text: 'Suitable only for sophisticated investors with the financial capacity to absorb a total loss of capital and the time horizon — typically three to seven-plus years — to wait for an exit.',
      },

      { type: 'h3', text: 'How we help' },
      {
        type: 'p',
        text: 'We bring opportunities (indicative valuations and pricing) only from companies on which we have done meaningful diligence — the founders, the cap table, the latest funding round, the sector context, the listing timeline if disclosed. We do not push pre-IPO as a primary recommendation. We always discuss the risks first and only proceed if the allocation makes sense within your overall portfolio.',
      },
    ]),
  },

  // 5. Insurance
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Insurance' },

      { type: 'h3', text: 'Life insurance' },
      {
        type: 'p',
        text: 'Pure protection — term plans — to provide a defined sum to your dependents if something happens to you during the policy term. We strongly favour term plans over Unit-Linked Insurance Plans (ULIPs) and traditional endowment plans for pure life cover. Term plans are dramatically cheaper for the same sum assured and they do not blend insurance with investment, which keeps the decision honest in both directions.',
      },

      { type: 'h3', text: 'Health insurance' },
      {
        type: 'p',
        text: 'Hospitalisation costs are the single largest unexpected expense most middle-class Indian families face. A working professional with dependents and no health cover is one unfortunate diagnosis away from depleting decades of savings. A well-structured family floater or individual policy with an appropriate sum assured is a baseline, not a luxury.',
      },

      { type: 'h3', text: 'How we help' },
      {
        type: 'p',
        text: 'We assess your specific risk profile — dependents, existing health conditions, current employer cover and its continuity post-retirement — and recommend a plan from our IRDAI-registered insurer partners. We disclose insurance commissions in writing on the recommendation note so the conversation about “why this plan” is separable from the question of how we are paid.',
      },
    ]),
  },

  // 6. Loans
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Loans' },

      { type: 'h3', text: 'When loans make sense in a portfolio' },
      {
        type: 'p',
        text: 'Some financial moves are loan-funded by design — home, education, occasionally vehicle. We help structure these so that the EMI is affordable across realistic income scenarios and the total interest paid over the loan’s life is understood at the outset, not discovered amortisation table by amortisation table.',
      },

      { type: 'h3', text: 'Loans against securities' },
      {
        type: 'p',
        text: 'A loan against your existing portfolio of mutual funds, listed equities, or bonds, for short-term liquidity needs. The advantage is that you do not have to liquidate the position and trigger a capital-gains tax event. The trade-off is interest cost and margin maintenance — if the value of the pledged securities falls, the lender may call for top-up collateral or partial repayment. Useful in specific situations; not a default solution.',
      },

      { type: 'h3', text: 'How we help' },
      {
        type: 'p',
        text: 'We compare offers from our partner lenders — published interest rates are indicative and subject to your specific credit profile — and explain the trade-offs in plain language: rate vs tenure, fixed vs floating, processing fees, prepayment penalties, and conversion options.',
      },
    ]),
  },

  // 7. Estate planning
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Estate planning' },

      { type: 'h3', text: 'Why it matters' },
      {
        type: 'p',
        text: 'A portfolio without a clear succession plan can become a multi-year legal headache for your family at the worst possible time. Estate planning is the paperwork that protects what you have built — and ensures the wealth transfers without dispute, delay, or unnecessary tax leakage.',
      },

      { type: 'h3', text: 'What we help with' },
      {
        type: 'p',
        text: 'Nomination across your investment accounts (very frequently missing or out of date), updating bank, demat, and mutual-fund nominations to reflect current intent, basic Will-drafting referrals to legal partners, and understanding HUF and trust structures where the family situation calls for them.',
      },

      { type: 'h3', text: 'What we do not do' },
      {
        type: 'p',
        text: 'We are not lawyers. For Wills, codicils, family trusts, and any contested succession matter, we refer you to qualified legal professionals with whom we have working relationships. We help with the financial-product-side documentation that complements the legal work.',
      },
    ]),
  },

  // 8. Why work with us (two-column)
  {
    blockType: 'two-column',
    columnRatio: '50_50',
    verticalAlignment: 'top',
    leftContent: {
      type: 'text',
      text: lexicalDoc([
        { type: 'h2', text: 'Why work with us for these products' },
        {
          type: 'p',
          text: 'Two decades across multiple product types — not just bonds. Saaransh has placed FDs at every kind of bank and NBFC, advised families on term-life and health cover, and structured pre-IPO opportunities for HNI clients across cycles. The breadth means we can recognise when a product genuinely fits and when it is being pushed because the commission is rich.',
        },
        {
          type: 'p',
          text: 'As a registered sub-broker of Prudent Corporate Advisory Services and a referral partner for SMC Global Securities and Kedia Capital, and with IRDAI-registered insurance partners, our access to product lineups is broader than the typical single-channel distributor.',
        },
      ]),
    },
    rightContent: {
      type: 'text',
      text: lexicalDoc([
        { type: 'h3', text: 'Goal first, every time' },
        {
          type: 'p',
          text: 'Every product we recommend traces back to a specific goal you have told us about — “I need ₹1 lakh per month in retirement”, “I need to cover this mortgage liability if I am not around”, “I want to lock in this rate for the next five years”. The product is the means, not the starting point.',
        },
        { type: 'h3', text: 'Senior people on the call' },
        {
          type: 'p',
          text: 'For less-common product types — pre-IPO, structured insurance, loans against securities — you really do want a senior person on the call. That is what you get. No script, no escalation queue.',
        },
      ]),
    },
  },

  // 9. Important notes
  {
    blockType: 'text-block',
    width: 'medium',
    alignment: 'left',
    content: lexicalDoc([
      { type: 'h2', text: 'Important notes' },
      {
        type: 'p',
        text: 'All prices, rates, returns, yields, and valuations shown anywhere on this site are indicative. Actual terms depend on the time of transaction, the issuing institution’s prevailing offer, your specific profile (KYC, residency, accreditation where applicable), and broader market conditions.',
      },
      {
        type: 'p',
        text: 'We are not a registered Investment Advisor under SEBI. We operate as a registered sub-broker of Prudent Corporate Advisory Services Limited and a referral partner for SMC Global Securities Limited and Kedia Capital Services Private Limited. For insurance, we transact through IRDAI-registered partners.',
      },
      {
        type: 'p',
        text: 'For tax-specific questions on any of the products discussed here, consult a qualified chartered accountant or tax advisor. For Will drafting, trust formation, or any contested succession matter, consult a qualified lawyer. We refer in both cases.',
      },
    ]),
  },

  // 10. Closing CTA
  {
    blockType: 'cta-banner',
    headline: 'Tell us your portfolio gap. We’ll suggest what fits.',
    subheadline: 'Goal-first, indicative pricing, no product of the month.',
    textColor: 'light',
    alignment: 'center',
    ctaPrimary: {
      enabled: true,
      label: 'Enquire Now',
      link: '/enquire?type=other_product',
      style: 'solid',
    },
  },
]

/* ────────────────────────── Exported pages ────────────────────────── */

export const MARKETING_PAGES: MarketingPageDef[] = [
  {
    slug: 'mutual-funds',
    title: 'Mutual Funds',
    metaTitle: 'Mutual Funds, simplified | Satyakii Finadvisors',
    // Capped at 160 chars per Pages collection validator.
    metaDescription:
      'Mutual fund categories, ways to invest (SIP, lumpsum, STP, SWP), tax treatment, and risks — in plain English, with two decades of advisory behind it.',
    adminNote: ADMIN_NOTE_MF,
    layout: mfLayout,
  },
  {
    slug: 'more-products',
    title: 'Other Products',
    // Capped at 60 chars per Pages collection validator.
    metaTitle: 'Other Products: FDs, Pre-IPO & more | Satyakii Finadvisors',
    // Capped at 160 chars per Pages collection validator.
    metaDescription:
      'Fixed deposits, pre-IPO equity, insurance, loans, and estate planning — explained honestly with the same indicative-pricing discipline as our bond work.',
    adminNote: ADMIN_NOTE_OP,
    layout: opLayout,
  },
]
