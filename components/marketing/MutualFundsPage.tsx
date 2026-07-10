/**
 * /mutual-funds — custom-coded marketing page.
 *
 * Rendered directly by app/(frontend)/mutual-funds/page.tsx when the
 * `mutualFundsListingEnabled` feature flag is OFF. Does NOT pull content
 * from the Pages collection.
 *
 * Saaransh cannot edit this page from the admin panel. To change copy,
 * the developer (Aadi) edits this file. See docs/admin-guide.md.
 *
 * Section order (per Phase 15 spec):
 *   1.  Hero (full-viewport, left text + right illustration)
 *   2.  "Sahi Hai" reframe (centered narrow prose + pull-quote)
 *   3.  What are mutual funds? (2-col w/ inline SVG flow diagram)
 *   4.  Types of mutual funds (5 category cards on tinted bg)
 *   5.  How to invest — modes (expandable cards)
 *   6.  Tax treatment (responsive comparison table)
 *   7.  Risks (2-col grid w/ mandatory disclaimer)
 *   8.  Why work with us (id="our-approach", 2x2 differentiator grid)
 *   9.  Our process (5 numbered steps)
 *   10. FAQ (accordion)
 *   11. Final CTA (accent background)
 *
 * HR compliance:
 *   - HR1: no "guaranteed" / "100% safe" / "risk-free" / "best returns"
 *   - HR2: every CTA "Enquire about Mutual Funds" → /enquire?type=mutual_fund
 *   - HR3: every numeric (tax %, SIP minimums) qualified with "indicative"
 *          or "subject to change"
 */

import {
  Activity,
  Anchor,
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Coins,
  Compass,
  Droplets,
  FileText,
  History,
  LineChart,
  Network,
  PhoneCall,
  PieChart,
  Repeat,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { FaqAccordion, type FaqItem } from './FaqAccordion'
import { InvestmentModeCard } from './InvestmentModeCard'
import {
  Callout,
  DisplayHeading,
  Eyebrow,
  FeatureCard,
  MarketingSection,
  NumberedStep,
  ProseBody,
  PullQuote,
  RiskBar,
  SectionHeading,
} from './_primitives'
import { Button } from '@/components/ui/button'

/* ───────────────────────── Data tables ───────────────────────── */

const FUND_CATEGORIES: Array<{
  icon: typeof TrendingUp
  name: string
  oneLiner: string
  examples: string
  risk: 0 | 1 | 2 | 3 | 4
}> = [
  {
    icon: TrendingUp,
    name: 'Equity',
    oneLiner: 'Invests primarily in stocks. Higher risk, higher long-term return potential.',
    examples: 'Large-cap · Mid-cap · Small-cap · Flexi-cap · ELSS',
    risk: 4,
  },
  {
    icon: Anchor,
    name: 'Debt',
    oneLiner: 'Bonds and money-market instruments. Lower volatility, more modest returns.',
    examples: 'Liquid · Short duration · Gilt · Credit risk',
    risk: 1,
  },
  {
    icon: Activity,
    name: 'Hybrid',
    oneLiner: 'A mix of equity and debt. Risk profile depends on the equity share.',
    examples: 'Aggressive hybrid · Conservative hybrid · Balanced advantage',
    risk: 2,
  },
  {
    icon: Target,
    name: 'Solution-oriented',
    oneLiner: 'Designed for specific life goals. Often with a 5-year or goal-linked lock-in.',
    examples: 'Retirement · Children’s education',
    risk: 3,
  },
  {
    icon: BarChart3,
    name: 'Index / ETF',
    oneLiner: 'Passively tracks an index. Low cost, no manager discretion.',
    examples: 'Nifty 50 index · Sensex ETF · Nifty Next 50',
    risk: 3,
  },
]

const INVESTMENT_MODES: Array<{
  icon: typeof Wallet
  name: string
  oneLiner: string
  example: string
}> = [
  {
    icon: Wallet,
    name: 'Lumpsum',
    oneLiner: 'A one-time investment. Used for windfalls or strategic entry points.',
    example:
      'You receive a ₹10L bonus and deploy it into a flexi-cap fund in a single transaction. The whole amount is exposed to market movements from day one — bigger timing risk, no rupee-cost averaging.',
  },
  {
    icon: CalendarClock,
    name: 'SIP (Systematic Investment Plan)',
    oneLiner: 'Fixed amount, regular intervals. Smooths volatility through averaging.',
    example:
      '₹10,000 every month into an equity fund for 10 years. You buy more units when NAV is low, fewer when high. Over time, the average entry price stays disciplined regardless of timing.',
  },
  {
    icon: TrendingUp,
    name: 'Step-up SIP',
    oneLiner: 'SIP that automatically increases each year. Matches rising income.',
    example:
      'Start with a ₹10,000 SIP that grows 10% per year. Year one: ₹10K/mo. Year five: ₹14.6K/mo. Your investment pace stays ahead of salary growth and inflation.',
  },
  {
    icon: TrendingDown,
    name: 'SWP (Systematic Withdrawal Plan)',
    oneLiner: 'Regular withdrawals from a corpus. Common in retirement income planning.',
    example:
      'A ₹1Cr corpus in a hybrid fund. ₹50,000 withdrawn on the 1st of every month. Capital remains invested between withdrawals; payouts depend on NAV at the withdrawal date.',
  },
  {
    icon: Repeat,
    name: 'STP (Systematic Transfer Plan)',
    oneLiner: 'Automated transfers between funds. Reduces lump-sum timing risk.',
    example:
      'Park a ₹25L lumpsum in a liquid fund and transfer ₹2L per month into an equity fund over 12-13 months. Smooths your entry into equities without staying in cash.',
  },
]

const TAX_ROWS: Array<{
  type: string
  shortTerm: string
  longTerm: string
}> = [
  {
    type: 'Equity-oriented (≥ 65% equity)',
    shortTerm: 'STCG 15% if held < 1 year',
    longTerm:
      'LTCG 10% on gains above ₹1L per year, if held ≥ 1 year',
  },
  {
    type: 'Debt funds',
    shortTerm: 'As per income tax slab',
    longTerm: 'Same as STCG — no special LTCG concession (post-Apr 2023)',
  },
  {
    type: 'Hybrid (aggressive ≥ 65% equity)',
    shortTerm: 'Equity rules',
    longTerm: 'Equity rules',
  },
  {
    type: 'Hybrid (conservative < 65% equity)',
    shortTerm: 'Debt rules',
    longTerm: 'Debt rules',
  },
  {
    type: 'ELSS',
    shortTerm: 'Locked-in 3 years; treated as equity LTCG on exit',
    longTerm:
      'LTCG 10% on gains above ₹1L per year. Up to ₹1.5L investment qualifies for Section 80C deduction (subject to current Finance Act).',
  },
]

const RISKS: Array<{ icon: typeof TrendingDown; title: string; body: string }> =
  [
    {
      icon: LineChart,
      title: 'Market risk',
      body: 'NAVs can fall as well as rise. Equity-heavy schemes can see 25-35% drawdowns from peak across full cycles — this is normal market behaviour, not failure.',
    },
    {
      icon: TrendingDown,
      title: 'Interest rate risk',
      body: 'Debt fund NAVs, especially in long-duration schemes, fall when interest rates rise. Even a high-quality gilt fund is exposed to this.',
    },
    {
      icon: FileText,
      title: 'Credit risk',
      body: 'Funds holding lower-rated paper — particularly credit-risk-category funds — can experience abrupt NAV falls on default or downgrade events.',
    },
    {
      icon: Droplets,
      title: 'Liquidity risk',
      body: 'Some thematic, sectoral, and small-cap schemes can see days where meaningful redemptions are hard to honour at fair value.',
    },
    {
      icon: CalendarClock,
      title: 'Exit-load risk',
      body: 'Early redemption typically attracts an exit load — commonly 1% if redeemed within 12 months on equity funds (scheme-specific).',
    },
    {
      icon: PieChart,
      title: 'No assured returns',
      body: 'No category of mutual fund offers assured returns, including those marketed as “low risk”. The risk-o-meter is a starting point, not a promise.',
    },
  ]

const DIFFERENTIATORS: Array<{
  icon: typeof History
  title: string
  body: string
}> = [
  {
    icon: History,
    title: 'Two decades of category history',
    body: 'Saaransh has seen funds across multiple cycles. He knows which AMCs have changed style, which fund managers have moved, and which strategies actually delivered over 15+ years vs which had a hot 3-year run.',
  },
  {
    icon: Network,
    title: 'Two principal brokers, broader access',
    body: 'As a registered sub-broker of Prudent Corporate and a referral partner for SMC Global and Kedia Capital, we work across multiple AMC channels — including Direct Plans where appropriate for the client.',
  },
  {
    icon: Compass,
    title: 'Goal-first selection',
    body: 'We start with what you want the money for. Retirement in 25 years, child’s tuition in 8 years, monthly income in 5 years. Each goal pulls a different fund mix; we reverse-engineer from the goal.',
  },
  {
    icon: PhoneCall,
    title: 'Real conversations, not scripts',
    body: 'When you enquire, Saaransh or a senior team member responds. We explain our reasoning before, during, and after the transaction — and we are still available the day you want to switch or redeem.',
  },
]

const FAQS: FaqItem[] = [
  {
    q: 'What is the minimum investment for an SIP?',
    a: (
      <>
        Most funds accept ₹500 per month for SIPs (varies by AMC).
        Some accept ₹100. Lumpsum minimums are usually ₹1,000 to ₹5,000.
      </>
    ),
  },
  {
    q: 'Direct plans vs Regular plans — which should I choose?',
    a: (
      <>
        Direct plans have lower expense ratios because distributor commission
        is removed. Regular plans bundle that commission, which compounds over
        long horizons. Both hold the same underlying portfolio managed by the
        same fund manager. We can advise on either depending on the level of
        ongoing guidance you want.
      </>
    ),
  },
  {
    q: 'How long does redemption take?',
    a: (
      <>
        Liquid funds typically settle by T+1 working day. Equity funds settle
        T+2 to T+3. Debt funds settle T+1 to T+3. (Depends on
        AMC cut-off times and the specific scheme.)
      </>
    ),
  },
  {
    q: 'Will you help review my existing portfolio?',
    a: (
      <>
        Yes. We review your current holdings across AMCs and share information
        on options based on your evolving goals, tax position, and prevailing
        market context. The review is part of our service, not a separate
        engagement.
      </>
    ),
  },
  {
    q: 'How are you compensated?',
    a: (
      <>
        We earn brokerage from SMC Global Securities or Prudent Corporate
        Advisory Services based on transactions you choose to make through
        them. Our compensation does not vary by which specific fund you
        choose. We disclose compensation details in writing on request.
      </>
    ),
  },
  {
    q: 'What if I want to switch funds later?',
    a: (
      <>
        Switching between schemes within the same AMC, redeeming entirely,
        and rebalancing across AMCs are all supported. Switches and
        redemptions can attract exit loads (typically 1% within 12 months on
        equity funds — scheme-specific) and short-term capital
        gains tax depending on the holding period.
      </>
    ),
  },
]

const PROCESS_STEPS: Array<{ title: string; body: string }> = [
  { title: 'You enquire', body: 'Through the form, a call, or WhatsApp. No obligation, no auto-enrolment.' },
  { title: 'We schedule a call', body: 'About 30 minutes, free. We understand your goal, horizon, and risk tolerance.' },
  { title: 'We share an information note', body: 'A short written brief with the relevant scheme information and documents linked.' },
  { title: 'You decide; the broker executes offline', body: 'Transactions happen through SMC Global or Prudent Corporate channels, based on your decision.' },
  { title: 'Quarterly check-ins, ad-hoc reviews', body: 'On a regular cadence — and whenever you want to add, redeem, switch, or rebalance.' },
]

/* ───────────────────────── Page component ───────────────────────── */

export function MutualFundsPage() {
  const enquireHref = '/enquire?type=mutual_fund'

  return (
    <article className="bg-background">
      {/* ─────────────── 1. Hero ─────────────── */}
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-32 -top-24 -z-10 h-[28rem] w-[28rem] rounded-full bg-primary/[0.08] blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 bottom-0 -z-10 h-[24rem] w-[24rem] rounded-full bg-primary/[0.05] blur-3xl"
        />
        <div className="mx-auto flex w-full max-w-[80rem] flex-col items-center gap-10 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 lg:min-h-[calc(100vh-4rem)] lg:flex-row lg:items-center lg:gap-16 lg:px-8 lg:py-0">
          {/* Left: text */}
          <div className="lg:w-[55%]">
            <Eyebrow>Mutual Funds</Eyebrow>
            <div className="mt-4">
              <DisplayHeading>
                Built for goals, <span className="text-primary">not noise.</span>
              </DisplayHeading>
            </div>
            <ProseBody size="lg" className="mt-5 sm:mt-6">
              Mutual funds work. Choosing the right ones for your goals, time
              horizon, and risk profile is what takes experience. We do that
              part.
            </ProseBody>
            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              <Button href={enquireHref} size="lg" className="w-full sm:w-auto">
                Enquire about Mutual Funds <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                href="#our-approach"
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
              >
                Read our approach
              </Button>
            </div>
          </div>

          {/* Right: abstract concentric arcs (inline SVG, no asset needed) */}
          <div className="w-full max-w-md lg:w-[45%] lg:max-w-none">
            <svg
              viewBox="0 0 400 400"
              role="img"
              aria-label="Abstract illustration of concentric arcs and ascending bars suggesting compounding growth"
              className="w-full"
            >
              {/* Concentric arcs */}
              <g
                fill="none"
                strokeWidth="2"
                className="stroke-primary"
                opacity="0.18"
              >
                <circle cx="200" cy="240" r="80" />
                <circle cx="200" cy="240" r="120" />
                <circle cx="200" cy="240" r="160" />
                <circle cx="200" cy="240" r="200" />
              </g>
              {/* Ascending bars */}
              <g className="fill-primary">
                <rect x="120" y="220" width="22" height="40" rx="4" opacity="0.4" />
                <rect x="160" y="190" width="22" height="70" rx="4" opacity="0.55" />
                <rect x="200" y="150" width="22" height="110" rx="4" opacity="0.7" />
                <rect x="240" y="100" width="22" height="160" rx="4" opacity="0.85" />
                <rect x="280" y="50" width="22" height="210" rx="4" />
              </g>
              {/* Trajectory arc */}
              <path
                d="M 100 280 Q 200 100 320 50"
                fill="none"
                strokeWidth="2.5"
                className="stroke-primary"
              />
              <circle cx="320" cy="50" r="6" className="fill-primary" />
            </svg>
          </div>
        </div>
      </section>

      {/* ─────────────── 2. Sahi Hai reframe ─────────────── */}
      <MarketingSection pad="lg">
        <div className="mx-auto max-w-[44rem] space-y-6 text-center">
          <Eyebrow tone="muted">On &ldquo;Mutual Funds Sahi Hai&rdquo;</Eyebrow>
          <SectionHeading align="center">
            AMFI&rsquo;s tagline is right. The question is which mutual fund is
            right for <span className="text-primary">you.</span>
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            The &ldquo;Mutual Funds Sahi Hai&rdquo; campaign by AMFI introduced
            millions of Indians to mutual fund investing. The message is
            correct: mutual funds are a legitimate, regulated, accessible way
            to invest. But the campaign deliberately keeps it simple. The next
            step — choosing which fund — requires understanding your goal,
            time horizon, tax situation, risk tolerance, and how a specific
            fund fits into your overall portfolio. That step is what we help
            with.
          </ProseBody>
        </div>
        <div className="mx-auto mt-10 max-w-[44rem]">
          <PullQuote>
            Most mutual fund mistakes happen at fund selection, not at fund
            category.
          </PullQuote>
        </div>
      </MarketingSection>

      {/* ─────────────── 3. What is a mutual fund, actually? ─────────────── */}
      <MarketingSection pad="lg">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[40%_60%] lg:gap-16">
          <div>
            <SectionHeading>What is a mutual fund, actually?</SectionHeading>
            <ProseBody className="mt-6">
              A pool of money from many investors, managed by a SEBI-registered
              fund manager, invested into a diversified portfolio of
              securities. You own units of the fund proportional to your
              investment, and the value of each unit (NAV) is published every
              business day.
            </ProseBody>
          </div>
          <div>
            <svg
              viewBox="0 0 600 280"
              role="img"
              aria-label="Diagram: multiple investors flow into a pooled fund, which is managed by a fund manager and invested into a diversified portfolio"
              className="h-auto w-full"
            >
              {/* Investors */}
              <g className="fill-foreground/[0.04] stroke-primary/40" strokeWidth="1.5">
                <circle cx="50" cy="60" r="20" />
                <circle cx="50" cy="140" r="20" />
                <circle cx="50" cy="220" r="20" />
              </g>
              <text x="50" y="65" className="fill-primary text-xs" textAnchor="middle" dy="4">👤</text>
              <text x="50" y="145" className="fill-primary text-xs" textAnchor="middle" dy="4">👤</text>
              <text x="50" y="225" className="fill-primary text-xs" textAnchor="middle" dy="4">👤</text>
              <text x="50" y="260" className="fill-muted text-[10px]" textAnchor="middle">Investors</text>

              {/* Arrows to fund */}
              <g className="stroke-primary/60" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)">
                <path d="M 75 60 Q 140 60, 200 140" />
                <path d="M 75 140 L 200 140" />
                <path d="M 75 220 Q 140 220, 200 140" />
              </g>

              {/* Pooled fund */}
              <rect x="200" y="100" width="120" height="80" rx="12" className="fill-primary/[0.08] stroke-primary" strokeWidth="2" />
              <text x="260" y="135" className="fill-foreground text-sm font-semibold" textAnchor="middle">Pooled fund</text>
              <text x="260" y="155" className="fill-muted text-[10px]" textAnchor="middle">(scheme NAV)</text>

              {/* Arrow to manager */}
              <path d="M 320 140 L 380 140" className="stroke-primary/60" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

              {/* Fund manager */}
              <rect x="380" y="105" width="100" height="70" rx="10" className="fill-foreground/[0.04] stroke-primary/60" strokeWidth="1.5" />
              <text x="430" y="135" className="fill-foreground text-xs font-semibold" textAnchor="middle">Fund manager</text>
              <text x="430" y="155" className="fill-muted text-[10px]" textAnchor="middle">(SEBI-registered)</text>

              {/* Arrow to portfolio */}
              <path d="M 480 140 L 535 140" className="stroke-primary/60" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

              {/* Portfolio dots */}
              <g className="fill-primary">
                <circle cx="555" cy="100" r="8" opacity="0.85" />
                <circle cx="575" cy="125" r="8" opacity="0.6" />
                <circle cx="545" cy="145" r="8" opacity="0.7" />
                <circle cx="575" cy="170" r="8" opacity="0.5" />
                <circle cx="555" cy="190" r="8" opacity="0.85" />
              </g>
              <text x="560" y="220" className="fill-muted text-[10px]" textAnchor="middle">Diversified portfolio</text>

              {/* Arrow marker */}
              <defs>
                <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 z" className="fill-primary/60" />
                </marker>
              </defs>
            </svg>
            <p className="mt-4 text-xs italic text-muted">
              Your money is pooled with other investors, managed by a
              SEBI-registered fund manager, and invested in a diversified
              portfolio. You own units proportional to your investment.
            </p>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 4. Types of mutual funds ─────────────── */}
      <MarketingSection pad="lg" tone="tint">
        <div className="mx-auto max-w-[44rem] text-center">
          <SectionHeading align="center">The mutual fund universe</SectionHeading>
          <ProseBody align="center" className="mx-auto mt-5">
            Five broad categories. Within each, dozens of sub-categories.
            Picking the right one starts with understanding what they do.
          </ProseBody>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {FUND_CATEGORIES.map((cat) => {
            const Icon = cat.icon
            return (
              <div
                key={cat.name}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  {cat.name}
                </h3>
                <p className="text-sm leading-relaxed text-muted">
                  {cat.oneLiner}
                </p>
                <div className="mt-auto space-y-3">
                  <RiskBar level={cat.risk} />
                  <p
                    className="text-[0.7rem] uppercase tracking-wider text-muted"
                    title={cat.examples}
                  >
                    Examples
                  </p>
                  <p className="text-xs text-foreground/80">{cat.examples}</p>
                </div>
              </div>
            )
          })}
        </div>
      </MarketingSection>

      {/* ─────────────── 5. Ways to invest ─────────────── */}
      <MarketingSection pad="lg">
        <div className="mx-auto max-w-[50rem] space-y-6 text-center">
          <SectionHeading align="center">
            Different ways to put money in (and take it out)
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            Five common mechanisms. Each fits a different situation — choosing
            the mode is as important as choosing the fund.
          </ProseBody>
        </div>
        <div className="mx-auto mt-12 grid max-w-[50rem] grid-cols-1 gap-4">
          {INVESTMENT_MODES.map((mode) => {
            // Pre-render the icon as JSX so the client component receives a
            // serialisable ReactNode rather than the LucideIcon function.
            const ModeIcon = mode.icon
            return (
              <InvestmentModeCard
                key={mode.name}
                icon={<ModeIcon className="h-5 w-5" />}
                name={mode.name}
                oneLiner={mode.oneLiner}
                example={mode.example}
              />
            )
          })}
        </div>
      </MarketingSection>

      {/* ─────────────── 6. Tax treatment ─────────────── */}
      <MarketingSection pad="lg" tone="tint">
        <div className="mx-auto max-w-[44rem] text-center">
          <SectionHeading align="center">
            How they&rsquo;re taxed (high level)
          </SectionHeading>
        </div>
        <div className="mx-auto mt-10 max-w-[60rem]">
          {/* Desktop / tablet table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-background sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-foreground/[0.03] text-xs font-semibold uppercase tracking-wide text-muted">
                  <th className="px-5 py-4">Fund type</th>
                  <th className="px-5 py-4">Short-term</th>
                  <th className="px-5 py-4">Long-term</th>
                </tr>
              </thead>
              <tbody>
                {TAX_ROWS.map((row, i) => (
                  <tr
                    key={i}
                    className="border-b border-border/60 last:border-0 align-top"
                  >
                    <td className="px-5 py-4 font-medium text-foreground">
                      {row.type}
                    </td>
                    <td className="px-5 py-4 text-muted">{row.shortTerm}</td>
                    <td className="px-5 py-4 text-muted">{row.longTerm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-4 sm:hidden">
            {TAX_ROWS.map((row, i) => (
              <div
                key={i}
                className="rounded-2xl border border-border bg-background p-5"
              >
                <p className="text-sm font-semibold text-foreground">
                  {row.type}
                </p>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-[0.65rem] uppercase tracking-wider text-muted">
                      Short-term
                    </dt>
                    <dd className="mt-1 text-muted">{row.shortTerm}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.65rem] uppercase tracking-wider text-muted">
                      Long-term
                    </dt>
                    <dd className="mt-1 text-muted">{row.longTerm}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <Callout tone="warning" icon={Sparkles}>
              Tax rules change frequently. These rates reflect FY 2025-26
              and may not match the current Finance Act. Consult a qualified
              tax advisor for your specific situation.
            </Callout>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 7. Risks ─────────────── */}
      <MarketingSection pad="lg">
        <div className="mx-auto max-w-[50rem] space-y-6 text-center">
          <SectionHeading align="center">
            What you need to know about risk
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            Mutual funds are regulated investments. They are not assured.
            Here&rsquo;s the honest list of risks we&rsquo;ll discuss with you
            before you decide anything.
          </ProseBody>
        </div>
        <div className="mx-auto mt-12 grid max-w-[60rem] grid-cols-1 gap-5 sm:grid-cols-2">
          {RISKS.map((r) => (
            <FeatureCard
              key={r.title}
              icon={r.icon}
              title={r.title}
              body={r.body}
            />
          ))}
        </div>
        <p className="mx-auto mt-10 max-w-[60rem] text-center text-sm italic text-muted">
          Mutual fund investments are subject to market risks. Read all
          scheme-related documents carefully before investing.
        </p>
      </MarketingSection>

      {/* ─────────────── 8. Why work with us ─────────────── */}
      <MarketingSection id="our-approach" pad="xl" tone="tint">
        <div className="mx-auto max-w-[50rem] space-y-5 text-center">
          <SectionHeading
            align="center"
            className="relative inline-block pb-3 after:absolute after:bottom-0 after:left-1/2 after:h-1 after:w-16 after:-translate-x-1/2 after:rounded-full after:bg-primary"
          >
            Why choose us for mutual fund investing
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            We&rsquo;re not a robo-advisor. We&rsquo;re not a call center.
            Here&rsquo;s the difference we offer.
          </ProseBody>
        </div>
        <div className="mx-auto mt-12 grid max-w-[60rem] grid-cols-1 gap-6 sm:grid-cols-2">
          {DIFFERENTIATORS.map((d) => (
            <FeatureCard
              key={d.title}
              icon={d.icon}
              title={d.title}
              body={d.body}
            />
          ))}
        </div>
      </MarketingSection>

      {/* ─────────────── 9. Our process ─────────────── */}
      <MarketingSection pad="lg">
        <div className="mx-auto max-w-[50rem] space-y-5 text-center">
          <SectionHeading align="center">How we work with you</SectionHeading>
          <ProseBody align="center" className="mx-auto">
            From your first message to the quarterly check-in years later.
          </ProseBody>
        </div>
        <ol className="mx-auto mt-14 grid max-w-[68rem] grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {PROCESS_STEPS.map((step, i) => (
            <li key={i}>
              <NumberedStep
                index={i + 1}
                title={step.title}
                body={step.body}
              />
            </li>
          ))}
        </ol>
      </MarketingSection>

      {/* ─────────────── 10. FAQ ─────────────── */}
      <MarketingSection pad="lg" tone="tint">
        <div className="mx-auto max-w-[50rem]">
          <SectionHeading align="center">Common questions</SectionHeading>
          <div className="mt-10">
            <FaqAccordion items={FAQS} />
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 11. Final CTA ─────────────── */}
      <MarketingSection tone="accent" pad="xl">
        <div className="mx-auto max-w-[44rem] space-y-6 text-center">
          <SectionHeading align="center" inverted>
            Ready to make your money work for a specific goal?
          </SectionHeading>
          <ProseBody align="center" inverted className="mx-auto">
            Tell us the goal. We&rsquo;ll translate it into a fund plan.
          </ProseBody>
          <div className="flex flex-col items-stretch justify-center pt-4 sm:flex-row sm:items-center">
            <Button
              href={enquireHref}
              variant="inverted"
              size="lg"
              className="w-full sm:w-auto"
            >
              Enquire about Mutual Funds <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <p className="mx-auto max-w-[40rem] pt-2 text-xs leading-relaxed text-white/70">
            No charge for the initial consultation. We&rsquo;re paid by SMC
            Global or Prudent Corporate based on transactions you choose to
            make. We disclose compensation details in writing.
          </p>
          <p className="flex items-center justify-center gap-2 pt-1 text-xs text-white/60">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            <span>You stay in control of every decision.</span>
          </p>
          <p className="pt-1 text-[0.65rem] uppercase tracking-wider text-white/50">
            <Coins className="-mt-1 mr-1 inline h-3 w-3" aria-hidden /> AMFI registration details available on request via the Compliance section
          </p>
        </div>
      </MarketingSection>
    </article>
  )
}
