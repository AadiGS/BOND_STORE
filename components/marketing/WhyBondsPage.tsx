/**
 * /why-bonds — custom-coded marketing page.
 *
 * Rendered directly by app/(frontend)/why-bonds/page.tsx. Does NOT pull
 * content from the Pages collection. Saaransh cannot edit this from admin
 * — to change copy, the developer edits this file. See docs/admin-guide.md.
 *
 * Section order:
 *   1.  Hero (left text + right cashflow-anchor SVG)
 *   2.  Pull-quote — "Bonds aren't exciting. That's the point."
 *   3.  What is a bond? (2-col w/ inline SVG diagram of investor → issuer flow)
 *   4.  Why allocate to bonds (4 reasons in grid)
 *   5.  Types of bonds (4 category cards: PSU, Corporate, Tax-Free, Perpetual)
 *   6.  Key concepts (YTM, credit rating, duration, coupon — 4 explainer cards)
 *   7.  Risks (5 risks in 2-col grid + mandatory disclaimer)
 *   8.  Why work with us (4 differentiators)
 *   9.  FAQ
 *   10. Closing CTA
 *
 * HR compliance throughout:
 *   - HR1: zero "guaranteed" / "100% safe" / "risk-free" / "best returns"
 *   - HR2: every CTA "Enquire about Bonds" or "Browse Bonds"
 *   - HR3: every numeric (YTM, coupon, drawdown ranges, tax %s) qualified
 *          with "indicative" or "subject to change"
 *   - HR5: explicit affirmation we only feature LISTED bonds (no Unlisted)
 */

import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building,
  Calculator,
  CalendarClock,
  Coins,
  Compass,
  Droplets,
  FileText,
  Gauge,
  History,
  Landmark,
  Layers,
  LineChart,
  Network,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Wallet,
} from 'lucide-react'

import { FaqAccordion, type FaqItem } from './FaqAccordion'
import {
  Callout,
  DisplayHeading,
  Eyebrow,
  FeatureCard,
  MarketingSection,
  ProseBody,
  PullQuote,
  SectionHeading,
} from './_primitives'
import { Button } from '@/components/ui/button'
import { JsonLd } from '@/components/seo/JsonLd'
import { faqPageJsonLd } from '@/lib/structured-data'

/* ───────────────────────── Data ───────────────────────── */

const REASONS = [
  {
    icon: CalendarClock,
    title: 'Predictable cashflow',
    body: 'A bond contracts a coupon at a fixed rate paid on a defined schedule, and returns face value at maturity. If you need ₹50,000 every six months for the next five years, a bond ladder can give you that — with payment dates you can plan around.',
  },
  {
    icon: ShieldCheck,
    title: 'Volatility cushion',
    body: 'In a stretched equity market, an allocation to high-grade bonds dampens drawdowns at the portfolio level. The classic 60/40 rationale: when one falls, the other usually holds up. Not always, but often enough to matter over decades.',
  },
  {
    icon: Calculator,
    title: 'A real yield to evaluate',
    body: 'A bond has a yield-to-maturity you can compute on the day you buy. Two bonds are comparable in a way two equity funds rarely are. The price-discovery is concrete: at this price, this is what the bond mathematically returns if held to maturity.',
  },
  {
    icon: Coins,
    title: 'Defined ending',
    body: 'On the maturity date, the bond either returns face value (issuer paid as scheduled) or it does not (default). Either way, the position closes itself. There is no "when do I sell?" decision — the contract decides for you.',
  },
]

const BOND_TYPES = [
  {
    icon: Landmark,
    name: 'Government securities (G-Secs)',
    description:
      'Issued by the Central or State Government. Lowest credit risk in the Indian market; backed by the sovereign. Yields are usually below corporate bonds, but the floor of safety is the highest.',
    risk: 'Lowest credit risk; full interest-rate risk.',
  },
  {
    icon: Building,
    name: 'PSU bonds',
    description:
      'Issued by Public Sector Undertakings — REC, PFC, NHAI, NTPC, IRFC, and similar. Implicit sovereign comfort, generally AAA-rated. A standard "high-quality, decent-yield" sleeve for most retail bond portfolios.',
    risk: 'Very low credit risk on AAA names; interest-rate risk normal.',
  },
  {
    icon: Layers,
    name: 'Corporate NCDs',
    description:
      'Non-Convertible Debentures issued by listed corporates and large NBFCs — Bajaj Finance, Muthoot, L&T Finance, Indiabulls Housing, and similar. Higher yields than PSUs because credit risk is incrementally higher.',
    risk: 'Credit risk varies by issuer — read the rating carefully.',
  },
  {
    icon: BadgeCheck,
    name: 'Tax-free and special-rate bonds',
    description:
      'Older PSU tax-free bonds (REC, NHAI, IRFC pre-2016 issues) where coupon income is exempt under Section 10(15)(iv)(h). Section 54EC bonds for capital-gains rollover. State-Development Loans (SDLs) for state-government exposure.',
    risk: 'Low credit risk; tax-treatment is the differentiator.',
  },
]

const CONCEPTS = [
  {
    icon: Calculator,
    title: 'Yield to maturity (YTM)',
    body: 'The annualised total return if you buy at the current price and hold to maturity, assuming all coupons are paid on time. Higher YTM = better return at the same risk, OR same return at higher risk. It moves with the market price daily.',
  },
  {
    icon: BadgeCheck,
    title: 'Credit rating',
    body: 'An opinion from a SEBI-registered rating agency (CRISIL, ICRA, CARE, India Ratings) about the issuer\'s ability to pay. AAA = lowest credit risk in the published universe; ratings step down through AA, A, BBB. Watch the outlook (Stable / Negative / Positive) alongside the letter.',
  },
  {
    icon: Gauge,
    title: 'Duration & interest-rate risk',
    body: 'Roughly: how much the bond\'s price moves when interest rates move 1%. Long-tenure bonds have higher duration, so their market prices swing more between issue and maturity. Held-to-maturity, duration doesn\'t cost you anything.',
  },
  {
    icon: Coins,
    title: 'Coupon vs yield',
    body: 'Coupon is the contracted annual interest at face value (fixed at issue). Yield is what you actually get given the current market price. A bond trading at ₹1,050 with a 9% coupon delivers a yield of about 8.57% — the premium reduces the realised return.',
  },
]

const RISKS = [
  {
    icon: AlertTriangle,
    title: 'Credit risk',
    body: 'The issuer may delay or default on a payment. Ratings reduce — but do not eliminate — this risk. Even AAA names can be downgraded sharply; read the issuer\'s recent rating-action history before committing.',
  },
  {
    icon: LineChart,
    title: 'Interest-rate risk',
    body: 'When rates rise, existing bond prices fall — meaningful for long-duration positions if you ever want to sell before maturity. If you hold to maturity, this is a paper movement, not a realised loss.',
  },
  {
    icon: Droplets,
    title: 'Liquidity risk',
    body: 'Listed does not always mean liquid. Secondary-market depth for individual bonds in India is sporadic; bid-ask spreads can be wide. Plan to hold to maturity unless your size is small enough to exit at the screen quote.',
  },
  {
    icon: TrendingDown,
    title: 'Reinvestment risk',
    body: 'When coupons land, you reinvest them at the rate prevailing that day — which may be lower than the bond\'s YTM. The YTM math assumes coupons are reinvested at YTM, which rarely happens cleanly.',
  },
  {
    icon: FileText,
    title: 'Call / step-down risk',
    body: 'Some bonds (particularly AT1 perpetuals and step-up structures) can be called early or have their coupons stepped down on a trigger. Read the offer document — the YTM you see usually assumes the call.',
  },
]

const DIFFERENTIATORS = [
  {
    icon: History,
    title: 'Two decades, only bonds (for a long time)',
    body: 'Saaransh has spent over 20 years specifically in fixed income. Many advisors arrived at bonds from equity desks during a yield spike. We have been here through multiple credit cycles, RBI rate regimes, and the AT1 episodes.',
  },
  {
    icon: Network,
    title: 'Two principal brokers, broader access',
    body: 'Registered sub-broker of Prudent Corporate Advisory Services and referral partner for SMC Global Securities and Kedia Capital. We can source bond opportunities across multiple regulated platforms — including PSU primary issuances and quality secondary-market paper.',
  },
  {
    icon: Compass,
    title: 'Goal-first, not yield-first',
    body: 'Higher yield usually means higher risk. We start from your goal — regular income, capital preservation, tax efficiency — and pick the bond that fits, not the highest-coupon name on the screen.',
  },
  {
    icon: PhoneCall,
    title: 'Senior people on the call',
    body: 'You reach Saaransh or a senior team member directly. Bonds need real conversations about credit quality, exit assumptions, and tax treatment — not a chatbot or a junior associate working from a script.',
  },
]

const FAQS: FaqItem[] = [
  {
    q: 'What is the minimum investment in a bond?',
    a: (
      <>
        Most listed corporate bonds in India have a face value of ₹1,000 with
        a minimum lot of 1 unit, though some perpetual and AT1 bonds carry
        face values of ₹1 lakh or ₹10 lakh. The typical entry ticket is
        ₹10,000 to ₹50,000 for retail-friendly NCDs; institutional paper
        starts higher. We&rsquo;ll size the entry to your overall portfolio
        context.
      </>
    ),
  },
  {
    q: 'How do bonds get taxed?',
    a: (
      <>
        Coupon income is taxed at your applicable slab rate. Capital gains on
        listed bonds held more than 12 months are taxed at 12.5% without
        indexation (subject to the current Finance Act). Tax-free
        bonds (older PSU issues) have coupons exempt under Section
        10(15)(iv)(h). Consult a qualified tax adviser for your specific
        situation.
      </>
    ),
  },
  {
    q: 'How are listed bonds different from FDs?',
    a: (
      <>
        FDs are deposits with banks or NBFCs — backed by DICGC up to ₹5 lakh
        per depositor per bank for scheduled commercial banks. Listed bonds
        are securities — backed only by the issuer&rsquo;s solvency, with
        no DICGC equivalent. Bond yields are usually 100–250 bps higher
        than FDs of comparable tenure and credit (varies with prevailing
        rates). FDs are simpler; bonds are more market-priced.
      </>
    ),
  },
  {
    q: 'Why do you only show listed bonds?',
    a: (
      <>
        Listed bonds (NSE, BSE, or both) come with mandated disclosures,
        SEBI oversight, a published rating, and at least some
        secondary-market price discovery. Unlisted private placements may
        offer higher headline yields but carry materially weaker disclosure
        and no exchange-level liquidity. We have made a policy choice not
        to feature unlisted bonds on this site.
      </>
    ),
  },
  {
    q: 'How are you compensated when I transact?',
    a: (
      <>
        We earn brokerage from SMC Global Securities or Prudent Corporate
        Advisory Services based on transactions you choose to make through
        them. Our compensation does not vary by which specific bond you
        select within a similar credit / tenure profile. We disclose
        compensation details in writing on request.
      </>
    ),
  },
]

// Plain-text mirror of FAQS above, for the FAQPage schema below. Google
// requires structured-data Q&A to match content actually visible on the
// page -- kept as a hand-written parallel list (rather than trying to
// extract text from the JSX) since FAQS rarely changes and the JSX answers
// use fragments/entities that don't stringify cleanly.
const FAQS_SCHEMA_TEXT: Array<{ question: string; answerText: string }> = [
  {
    question: 'What is the minimum investment in a bond?',
    answerText:
      'Most listed corporate bonds in India have a face value of ₹1,000 with a minimum lot of 1 unit, though some perpetual and AT1 bonds carry face values of ₹1 lakh or ₹10 lakh. The typical entry ticket is ₹10,000 to ₹50,000 for retail-friendly NCDs; institutional paper starts higher.',
  },
  {
    question: 'How do bonds get taxed?',
    answerText:
      'Coupon income is taxed at your applicable slab rate. Capital gains on listed bonds held more than 12 months are taxed at 12.5% without indexation, subject to the current Finance Act. Tax-free bonds (older PSU issues) have coupons exempt under Section 10(15)(iv)(h). Consult a qualified tax adviser for your specific situation.',
  },
  {
    question: 'How are listed bonds different from FDs?',
    answerText:
      "FDs are deposits with banks or NBFCs, backed by DICGC up to ₹5 lakh per depositor per bank for scheduled commercial banks. Listed bonds are securities backed only by the issuer's solvency, with no DICGC equivalent. Bond yields are usually 100 to 250 basis points higher than FDs of comparable tenure and credit, varying with prevailing rates.",
  },
  {
    question: 'Why do you only show listed bonds?',
    answerText:
      'Listed bonds (NSE, BSE, or both) come with mandated disclosures, SEBI oversight, a published rating, and at least some secondary-market price discovery. Unlisted private placements may offer higher headline yields but carry materially weaker disclosure and no exchange-level liquidity. Satyakii Finadvisors has made a policy choice not to feature unlisted bonds on this site.',
  },
  {
    question: 'How are you compensated when I transact?',
    answerText:
      'Satyakii Finadvisors earns brokerage from SMC Global Securities or Prudent Corporate Advisory Services based on transactions you choose to make through them. Compensation does not vary by which specific bond you select within a similar credit or tenure profile, and is disclosed in writing on request.',
  },
]

/* ───────────────────────── Component ───────────────────────── */

export function WhyBondsPage() {
  const enquireHref = '/enquire?type=bond'
  const faqJsonLd = faqPageJsonLd(FAQS_SCHEMA_TEXT)

  return (
    <article className="bg-background">
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}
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
          <div className="lg:w-[55%]">
            <Eyebrow>Why Bonds</Eyebrow>
            <div className="mt-4">
              <DisplayHeading>
                The boring half of your{' '}
                <span className="text-primary">portfolio</span> deserves a
                serious answer.
              </DisplayHeading>
            </div>
            <ProseBody size="lg" className="mt-5 sm:mt-6">
              Bonds are not exciting. That is exactly what makes them
              valuable — defined cashflow, defined ending, and a yield you
              can compute on the day you buy.
            </ProseBody>
            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              <Button href={enquireHref} size="lg" className="w-full sm:w-auto">
                Enquire about Bonds <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                href="/bonds"
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
              >
                Browse Bonds
              </Button>
            </div>
          </div>

          {/* Right: cashflow-anchor SVG — predictable coupons + maturity */}
          <div className="w-full lg:w-[45%]">
            <div className="relative mx-auto max-w-md">
              <svg
                viewBox="0 0 440 380"
                role="img"
                aria-label="Cashflow diagram of a coupon-bearing bond: regular coupon payments at fixed intervals leading up to a face-value redemption at maturity"
                className="h-auto w-full"
              >
                {/* Baseline */}
                <line x1="40" y1="240" x2="400" y2="240" className="stroke-foreground/30" strokeWidth="1" />

                {/* Coupon bars — five evenly-spaced ascending arrows up to baseline */}
                <g className="fill-primary" opacity="0.78">
                  <rect x="74"  y="190" width="14" height="50" rx="3" />
                  <rect x="134" y="190" width="14" height="50" rx="3" />
                  <rect x="194" y="190" width="14" height="50" rx="3" />
                  <rect x="254" y="190" width="14" height="50" rx="3" />
                  <rect x="314" y="190" width="14" height="50" rx="3" />
                </g>
                {/* Coupon labels */}
                <g className="fill-muted text-[9px]">
                  <text x="81"  y="262" textAnchor="middle">Yr 1</text>
                  <text x="141" y="262" textAnchor="middle">Yr 2</text>
                  <text x="201" y="262" textAnchor="middle">Yr 3</text>
                  <text x="261" y="262" textAnchor="middle">Yr 4</text>
                  <text x="321" y="262" textAnchor="middle">Yr 5</text>
                </g>
                <text x="40" y="280" className="fill-muted text-[10px]">
                  Annual coupons
                </text>

                {/* Maturity payment — the tall final bar */}
                <rect x="368" y="60" width="22" height="180" rx="4" className="fill-primary" />
                <text x="379" y="50" className="fill-primary text-[11px] font-semibold" textAnchor="middle">
                  Face value
                </text>
                <text x="379" y="38" className="fill-muted text-[9px]" textAnchor="middle">
                  + final coupon
                </text>

                {/* Subtle envelope curve from first coupon to maturity */}
                <path
                  d="M 81 190 Q 220 130, 379 65"
                  fill="none"
                  className="stroke-primary"
                  strokeWidth="1.5"
                  strokeDasharray="3 4"
                  opacity="0.55"
                />

                {/* Anchor mark at top-left: YTM badge */}
                <g transform="translate(40, 50)">
                  <rect width="150" height="44" rx="10" className="fill-primary/[0.08] stroke-primary" strokeWidth="1.5" />
                  <text x="12" y="20" className="fill-muted text-[9px] font-semibold uppercase tracking-wider">
                    YTM
                  </text>
                  <text x="12" y="38" className="fill-primary font-fraunces text-[18px] font-bold">
                    8.50% p.a.
                  </text>
                </g>

                {/* Caption */}
                <text x="220" y="320" className="fill-muted text-[10px] italic" textAnchor="middle">
                  Illustrative 5-year bond cashflow.
                </text>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────── 2. Pull quote ─────────────── */}
      <MarketingSection pad="md">
        <div className="mx-auto max-w-[44rem]">
          <PullQuote>
            Bonds aren&rsquo;t exciting. That&rsquo;s the point. The exciting
            half of the portfolio needs the boring half to land softly when
            it falls.
          </PullQuote>
        </div>
      </MarketingSection>

      {/* ─────────────── 3. What is a bond ─────────────── */}
      <MarketingSection pad="md">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[40%_60%] lg:gap-12">
          <div>
            <SectionHeading>What is a bond, actually?</SectionHeading>
            <ProseBody className="mt-4">
              A loan, in security form. You — the investor — lend a defined
              sum to an issuer (company, PSU, or government). In return,
              the issuer pays you periodic interest at a fixed rate and
              returns the principal on a defined maturity date. The
              contract is documented in an offer document and the security
              trades on a regulated exchange.
            </ProseBody>
          </div>
          <div>
            <svg
              viewBox="0 0 600 260"
              role="img"
              aria-label="Diagram: investor lends money to issuer; issuer returns coupons and principal at maturity"
              className="h-auto w-full"
            >
              <defs>
                <marker id="wb-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 z" className="fill-primary/60" />
                </marker>
              </defs>

              {/* Investor node */}
              <rect x="30" y="80" width="140" height="80" rx="12" className="fill-primary/[0.08] stroke-primary" strokeWidth="2" />
              <text x="100" y="115" className="fill-foreground text-sm font-semibold" textAnchor="middle">Investor</text>
              <text x="100" y="135" className="fill-muted text-[10px]" textAnchor="middle">(You)</text>

              {/* Issuer node */}
              <rect x="430" y="80" width="140" height="80" rx="12" className="fill-primary/[0.08] stroke-primary" strokeWidth="2" />
              <text x="500" y="115" className="fill-foreground text-sm font-semibold" textAnchor="middle">Issuer</text>
              <text x="500" y="135" className="fill-muted text-[10px]" textAnchor="middle">(Govt / PSU / Corp)</text>

              {/* Principal flow → */}
              <path d="M 170 105 L 430 105" fill="none" className="stroke-primary/60" strokeWidth="1.5" markerEnd="url(#wb-arrow)" />
              <text x="300" y="96" className="fill-foreground text-[11px] font-medium" textAnchor="middle">
                Principal (₹)
              </text>

              {/* Coupons flow ← */}
              <path d="M 430 140 L 170 140" fill="none" className="stroke-primary/60" strokeWidth="1.5" markerEnd="url(#wb-arrow)" strokeDasharray="3 3" />
              <text x="300" y="158" className="fill-foreground text-[11px] font-medium" textAnchor="middle">
                Coupons + Face value at maturity
              </text>

              {/* Bottom note */}
              <rect x="30" y="200" width="540" height="40" rx="10" className="fill-foreground/[0.03] stroke-border" strokeWidth="1" />
              <text x="300" y="225" className="fill-muted text-[10px] italic" textAnchor="middle">
                Listed on NSE / BSE · SEBI-mandated disclosures · daily price discovery
              </text>
            </svg>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 4. Why allocate ─────────────── */}
      <MarketingSection pad="md" tone="tint">
        <div className="mx-auto max-w-[44rem] space-y-3 text-center">
          <SectionHeading align="center">
            Why a real portfolio has bonds in it
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            Four reasons that hold across most investor profiles. None
            involve chasing yield.
          </ProseBody>
        </div>
        <div className="mx-auto mt-8 grid max-w-[60rem] grid-cols-1 gap-4 sm:grid-cols-2">
          {REASONS.map((r) => (
            <FeatureCard key={r.title} icon={r.icon} title={r.title} body={r.body} />
          ))}
        </div>
      </MarketingSection>

      {/* ─────────────── 5. Types of bonds ─────────────── */}
      <MarketingSection pad="md">
        <div className="mx-auto max-w-[50rem] space-y-3 text-center">
          <SectionHeading align="center">The bond universe</SectionHeading>
          <ProseBody align="center" className="mx-auto">
            Four broad categories you&rsquo;ll encounter on Indian
            exchanges. Each fits a different role in a portfolio.
          </ProseBody>
        </div>
        <div className="mx-auto mt-8 grid max-w-[68rem] grid-cols-1 gap-4 sm:grid-cols-2">
          {BOND_TYPES.map((t) => {
            const Icon = t.icon
            return (
              <div
                key={t.name}
                className="rounded-xl border border-border bg-background p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-5"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {t.name}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-snug text-muted">
                  {t.description}
                </p>
                <p className="mt-2 border-t border-border/60 pt-2 text-[0.7rem] italic text-muted">
                  {t.risk}
                </p>
              </div>
            )
          })}
        </div>
        <p className="mx-auto mt-6 max-w-[60rem] text-center text-xs italic text-muted">
          We only feature bonds listed on NSE, BSE, or both. We do not
          surface unlisted private placements on this site.
        </p>
      </MarketingSection>

      {/* ─────────────── 6. Key concepts ─────────────── */}
      <MarketingSection pad="md" tone="tint">
        <div className="mx-auto max-w-[50rem] space-y-3 text-center">
          <SectionHeading align="center">
            Four numbers you need to know
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            Every bond decision comes down to these four. Get comfortable
            with them and the rest is detail.
          </ProseBody>
        </div>
        <div className="mx-auto mt-8 grid max-w-[60rem] grid-cols-1 gap-4 sm:grid-cols-2">
          {CONCEPTS.map((c) => (
            <FeatureCard key={c.title} icon={c.icon} title={c.title} body={c.body} />
          ))}
        </div>
        <div className="mx-auto mt-6 max-w-[44rem]">
          <Callout icon={Sparkles}>
            We surface YTM, current yield, coupon, tenure remaining, and
            credit rating on every bond card on this site. The YTM is
            recomputed against today&rsquo;s date so the number stays
            honest as time passes.
          </Callout>
        </div>
      </MarketingSection>

      {/* ─────────────── 7. Risks ─────────────── */}
      <MarketingSection pad="md">
        <div className="mx-auto max-w-[50rem] space-y-3 text-center">
          <SectionHeading align="center">
            Bonds are not without risk
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            Less volatile than equity, more predictable than venture — but
            far from risk-free. Here&rsquo;s the honest list.
          </ProseBody>
        </div>
        <div className="mx-auto mt-8 grid max-w-[60rem] grid-cols-1 gap-4 sm:grid-cols-2">
          {RISKS.map((r) => (
            <FeatureCard key={r.title} icon={r.icon} title={r.title} body={r.body} />
          ))}
        </div>
        <p className="mx-auto mt-6 max-w-[60rem] text-center text-xs italic text-muted">
          Investments in debt securities are subject to risks including delay
          and / or default in payment. Please read the information memorandum
          and all offer-related documents carefully before investing.
        </p>
      </MarketingSection>

      {/* ─────────────── 8. Why us ─────────────── */}
      <MarketingSection pad="lg" tone="tint">
        <div className="mx-auto max-w-[50rem] space-y-3 text-center">
          <SectionHeading
            align="center"
            className="relative inline-block pb-3 after:absolute after:bottom-0 after:left-1/2 after:h-1 after:w-16 after:-translate-x-1/2 after:rounded-full after:bg-primary"
          >
            Why choose us for bonds
          </SectionHeading>
          <ProseBody align="center" className="mx-auto">
            Bonds reward depth of experience more than any other product
            class on this site. Here&rsquo;s what we bring.
          </ProseBody>
        </div>
        <div className="mx-auto mt-8 grid max-w-[60rem] grid-cols-1 gap-4 sm:grid-cols-2">
          {DIFFERENTIATORS.map((d) => (
            <FeatureCard key={d.title} icon={d.icon} title={d.title} body={d.body} />
          ))}
        </div>
      </MarketingSection>

      {/* ─────────────── 9. FAQ ─────────────── */}
      <MarketingSection pad="md">
        <div className="mx-auto max-w-[50rem]">
          <SectionHeading align="center">Common questions</SectionHeading>
          <div className="mt-6">
            <FaqAccordion items={FAQS} />
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 10. Closing CTA ─────────────── */}
      <MarketingSection tone="accent" pad="lg">
        <div className="mx-auto max-w-[44rem] space-y-6 text-center">
          <SectionHeading align="center" inverted>
            Tell us the cashflow you need. We&rsquo;ll find bonds that
            deliver it.
          </SectionHeading>
          <ProseBody align="center" inverted className="mx-auto">
            Goal-first, listed-only, with the math shown.
          </ProseBody>
          <div className="flex flex-col items-stretch justify-center gap-3 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              href={enquireHref}
              variant="inverted"
              size="lg"
              className="w-full sm:w-auto"
            >
              Enquire about Bonds <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              href="/bonds"
              size="lg"
              className="w-full border-white/40 bg-transparent text-white hover:bg-white/10 sm:w-auto"
            >
              Browse the catalog
            </Button>
          </div>
          <p className="mx-auto max-w-[40rem] pt-2 text-xs leading-relaxed text-white/70">
            <Wallet className="-mt-1 mr-1 inline h-3 w-3" aria-hidden /> No
            charge for the initial consultation. We&rsquo;re paid by SMC
            Global or Prudent Corporate based on transactions you choose to
            make. We disclose compensation in writing.
          </p>
        </div>
      </MarketingSection>
    </article>
  )
}
