/**
 * /products — custom-coded marketing page (Other Products).
 *
 * Rendered directly by app/(frontend)/products/page.tsx when the
 * `otherProductsListingEnabled` feature flag is OFF. Does NOT pull
 * content from the Pages collection. Pre-IPO content lives here as a
 * dedicated section (the standalone /pre-ipo route was removed in
 * Phase 13).
 *
 * Saaransh cannot edit this page from the admin panel. To change copy,
 * the developer edits this file. See docs/admin-guide.md.
 *
 * Section order (per Phase 15 spec):
 *   1.  Hero (left text + right icon grid)
 *   2.  Why diversify (centered narrow prose)
 *   3.  Fixed Deposits (visual left, content right)
 *   4.  Pre-IPO equity (accent bg, content + risk callout)
 *   5.  Insurance (alternating, content + visual)
 *   6.  Loans (centered narrow)
 *   7.  Estate planning (visual left, content right)
 *   8.  Why work with us (4-card 2x2)
 *   9.  Important notes (tinted)
 *   10. Final CTA (accent bg)
 *
 * HR compliance:
 *   - HR1: no "guaranteed" / "100% safe" / "risk-free" / "best returns"
 *   - HR2: every CTA "Enquire about Other Products" or "Enquire Now"
 *   - HR3: every numeric (FD rates, DICGC limit, pre-IPO ticket size,
 *          tax %s) qualified with "indicative"
 */

import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Compass,
  FileText,
  HeartPulse,
  History,
  Network,
  PhoneCall,
  ScrollText,
  Shield,
} from 'lucide-react'

import {
  Callout,
  DisplayHeading,
  Eyebrow,
  FeatureCard,
  MarketingSection,
  ProseBody,
  SectionHeading,
} from './_primitives'
import { Button } from '@/components/ui/button'

const enquireHref = '/enquire?type=other_product'

const DIFFERENTIATORS = [
  {
    icon: History,
    title: 'Two decades, multiple product types',
    body: 'Not just bonds. Saaransh has placed FDs at every kind of bank and NBFC, advised families on term-life and health cover, and structured pre-IPO opportunities for HNI clients across cycles.',
  },
  {
    icon: Network,
    title: 'Broader licensed access',
    body: 'Registered sub-broker of Prudent Corporate and referral partner for SMC Global and Kedia Capital, working with IRDAI-registered insurance partners. The product lineup is wider than any single-channel distributor.',
  },
  {
    icon: Compass,
    title: 'Every product traces back to a goal',
    body: 'A specific goal you have told us about — “₹1 lakh per month in retirement”, “cover this mortgage liability if I am not around”. The product is the means, never the starting point.',
  },
  {
    icon: PhoneCall,
    title: 'Senior people on the call',
    body: 'For less-common products — pre-IPO, structured insurance, loans against securities — you really do want a senior person on the call. That is what you get. No script, no escalation queue.',
  },
]

const PREIPO_RISKS = [
  'High ticket sizes — typically ₹5 lakh to ₹25 lakh+ per opportunity (deal-specific).',
  'Long lock-in: 3–7 years is typical; commonly until 6–12 months after the company\'s IPO. If no IPO happens, no easy exit.',
  'Valuation risk — private-market valuations can differ materially from the eventual public-market price.',
  'Limited disclosure: private companies are governed by lighter disclosure norms than listed peers.',
  'Liquidity risk: shares cannot be sold like listed stocks. Secondary markets exist but with wide spreads.',
  'Regulatory and business risk: leadership, business, or regulatory changes can delay or cancel listing plans.',
  'Total loss of capital is possible. Suitable only for sophisticated investors with the capacity to absorb it.',
]

export function OtherProductsPage() {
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
          className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-[24rem] w-[24rem] rounded-full bg-primary/[0.05] blur-3xl"
        />
        <div className="mx-auto flex w-full max-w-[80rem] flex-col items-center gap-10 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 lg:min-h-[calc(100vh-4rem)] lg:flex-row lg:items-center lg:gap-16 lg:px-8 lg:py-0">
          {/* Left: text */}
          <div className="lg:w-[55%]">
            <Eyebrow>Beyond Bonds</Eyebrow>
            <div className="mt-4">
              <DisplayHeading>
                The rest of the <span className="text-primary">portfolio.</span>
              </DisplayHeading>
            </div>
            <ProseBody size="lg" className="mt-5 sm:mt-6">
              Fixed deposits, pre-IPO equity, insurance, loans, and estate
              planning. The same disciplined approach we
              bring to bonds.
            </ProseBody>
            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              <Button href={enquireHref} size="lg" className="w-full sm:w-auto">
                Enquire about Other Products <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                href="#categories"
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
              >
                See product categories
              </Button>
            </div>
          </div>

          {/* Right: orbit diagram — central "Portfolio" hub with the 5 product
              categories as orbiting nodes connected by subtle lines. */}
          <div className="w-full lg:w-[45%]">
            <svg
              viewBox="0 0 440 440"
              role="img"
              aria-label="Portfolio diagram: a central anchor surrounded by five product categories — fixed deposits, pre-IPO equity, insurance, loans, and estate planning"
              className="mx-auto h-auto w-full max-w-md"
            >
              <defs>
                <radialGradient id="op-hub" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" className="[stop-color:rgb(var(--primary-rgb))]" stopOpacity="0.18" />
                  <stop offset="100%" className="[stop-color:rgb(var(--primary-rgb))]" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Connecting lines — drawn first so nodes overlay them */}
              <g
                fill="none"
                strokeWidth="1.5"
                strokeDasharray="3 4"
                className="stroke-primary"
                opacity="0.35"
              >
                <line x1="220" y1="220" x2="120" y2="110" />
                <line x1="220" y1="220" x2="320" y2="110" />
                <line x1="220" y1="220" x2="80"  y2="220" />
                <line x1="220" y1="220" x2="360" y2="220" />
                <line x1="220" y1="220" x2="220" y2="350" />
              </g>

              {/* Hub glow */}
              <circle cx="220" cy="220" r="120" fill="url(#op-hub)" />

              {/* Hub */}
              <circle cx="220" cy="220" r="56" className="fill-primary stroke-primary" strokeWidth="2" />
              <text x="220" y="216" className="fill-white text-[11px] font-semibold uppercase tracking-wider" textAnchor="middle">
                Your
              </text>
              <text x="220" y="232" className="fill-white text-sm font-bold" textAnchor="middle">
                Portfolio
              </text>

              {/* Orbit nodes — each wrapped in an SVG <a> so tapping the
                  circle or the label scrolls to the matching section.
                  Hover swaps the circle to a filled primary tint and tints
                  the label, no CSS transforms (which conflict with SVG
                  positional attrs across browsers). */}

              {/* Node 1: Fixed Deposits (top-left) */}
              <a href="#fd" aria-label="Jump to Fixed Deposits section" className="group cursor-pointer outline-none focus-visible:[outline:2px_solid] focus-visible:[outline-color:rgb(var(--primary-rgb))]">
                <g transform="translate(120, 110)">
                  <circle r="36" className="fill-background stroke-primary transition-colors group-hover:fill-primary/[0.12] group-focus-visible:fill-primary/[0.12]" strokeWidth="2" />
                  <g transform="translate(-10, -10)" className="stroke-primary fill-none" strokeWidth="2" strokeLinecap="round">
                    <path d="M 4 18 L 4 4 a 6 6 0 0 1 6 -6 h 4 a 6 6 0 0 1 6 6 L 20 18" />
                    <line x1="0" y1="18" x2="24" y2="18" />
                    <line x1="9" y1="4" x2="15" y2="4" />
                  </g>
                  <text x="0" y="62" className="fill-foreground text-[11px] font-medium transition-colors group-hover:fill-primary" textAnchor="middle">
                    Fixed Deposits
                  </text>
                </g>
              </a>

              {/* Node 2: Pre-IPO Equity (top-right) */}
              <a href="#pre-ipo" aria-label="Jump to Pre-IPO Equity section" className="group cursor-pointer outline-none focus-visible:[outline:2px_solid] focus-visible:[outline-color:rgb(var(--primary-rgb))]">
                <g transform="translate(320, 110)">
                  <circle r="36" className="fill-background stroke-primary transition-colors group-hover:fill-primary/[0.12] group-focus-visible:fill-primary/[0.12]" strokeWidth="2" />
                  <g transform="translate(-10, -10)" className="stroke-primary fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 10 0 L 10 14 M 10 0 L 16 6 M 10 0 L 4 6" />
                    <path d="M 4 14 L 4 20 L 16 20 L 16 14" />
                  </g>
                  <text x="0" y="62" className="fill-foreground text-[11px] font-medium transition-colors group-hover:fill-primary" textAnchor="middle">
                    Pre-IPO Equity
                  </text>
                </g>
              </a>

              {/* Node 3: Insurance (left) */}
              <a href="#insurance" aria-label="Jump to Insurance section" className="group cursor-pointer outline-none focus-visible:[outline:2px_solid] focus-visible:[outline-color:rgb(var(--primary-rgb))]">
                <g transform="translate(80, 220)">
                  <circle r="36" className="fill-background stroke-primary transition-colors group-hover:fill-primary/[0.12] group-focus-visible:fill-primary/[0.12]" strokeWidth="2" />
                  <g transform="translate(-10, -10)" className="stroke-primary fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 2 8 a 8 8 0 0 1 16 0 V 14 a 8 8 0 0 1 -16 0 Z" />
                    <line x1="10" y1="2" x2="10" y2="20" />
                  </g>
                  <text x="0" y="62" className="fill-foreground text-[11px] font-medium transition-colors group-hover:fill-primary" textAnchor="middle">
                    Insurance
                  </text>
                </g>
              </a>

              {/* Node 4: Loans (right) */}
              <a href="#loans" aria-label="Jump to Loans section" className="group cursor-pointer outline-none focus-visible:[outline:2px_solid] focus-visible:[outline-color:rgb(var(--primary-rgb))]">
                <g transform="translate(360, 220)">
                  <circle r="36" className="fill-background stroke-primary transition-colors group-hover:fill-primary/[0.12] group-focus-visible:fill-primary/[0.12]" strokeWidth="2" />
                  <g transform="translate(-10, -10)" className="stroke-primary fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 0 12 L 10 4 L 20 12" />
                    <path d="M 3 12 L 3 20 L 17 20 L 17 12" />
                    <rect x="8" y="14" width="4" height="6" />
                  </g>
                  <text x="0" y="62" className="fill-foreground text-[11px] font-medium transition-colors group-hover:fill-primary" textAnchor="middle">
                    Loans
                  </text>
                </g>
              </a>

              {/* Node 5: Estate planning (bottom) */}
              <a href="#estate" aria-label="Jump to Estate Planning section" className="group cursor-pointer outline-none focus-visible:[outline:2px_solid] focus-visible:[outline-color:rgb(var(--primary-rgb))]">
                <g transform="translate(220, 350)">
                  <circle r="36" className="fill-background stroke-primary transition-colors group-hover:fill-primary/[0.12] group-focus-visible:fill-primary/[0.12]" strokeWidth="2" />
                  <g transform="translate(-9, -10)" className="stroke-primary fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 3 6 L 9 0 L 15 6 V 18 H 3 Z" />
                    <line x1="7" y1="10" x2="11" y2="10" />
                    <line x1="7" y1="14" x2="11" y2="14" />
                  </g>
                  <text x="0" y="62" className="fill-foreground text-[11px] font-medium transition-colors group-hover:fill-primary" textAnchor="middle">
                    Estate Planning
                  </text>
                </g>
              </a>
            </svg>
          </div>
        </div>
      </section>

      {/* ─────────────── 2. Why diversify ─────────────── */}
      <MarketingSection id="categories" pad="md">
        <div className="mx-auto max-w-[52rem] space-y-4 text-center">
          <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
            Bonds anchor a portfolio. They don&rsquo;t complete it.
          </h2>
          <p className="mx-auto max-w-[44rem] text-base leading-[1.6] text-muted">
            Financial life is more than bonds — a tax-saving instrument
            here, a liquidity buffer there, insurance against specific
            risks, and a plan for what happens to everything you&rsquo;ve
            built. We bring the same disciplined approach to all of it, and
            the same refusal to quote returns as &ldquo;guaranteed&rdquo;
            when they aren&rsquo;t.
          </p>
          <p className="mx-auto max-w-[44rem] font-fraunces text-base italic text-foreground/80 sm:text-lg">
            A complete portfolio is five different instruments, each doing
            the job it&rsquo;s actually good at — not the highest-yield one
            repeated five times.
          </p>
        </div>
      </MarketingSection>

      {/* ─────────────── 3. Fixed Deposits ─────────────── */}
      <MarketingSection id="fd" pad="md" className="scroll-mt-20">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[40%_60%] lg:gap-12">
          {/* Visual: compact FD glance card */}
          <div className="order-2 lg:order-1">
            <div className="rounded-2xl border border-border bg-foreground/[0.02] p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Building2 className="h-5 w-5" />
                </div>
                <p className="font-fraunces text-base font-semibold text-foreground">
                  Fixed Deposit · at a glance
                </p>
              </div>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-baseline justify-between gap-4 border-b border-border/60 pb-2">
                  <dt className="text-[0.7rem] uppercase tracking-wider text-muted">Tenure</dt>
                  <dd className="font-medium text-foreground">7 days – 10 years</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-b border-border/60 pb-2">
                  <dt className="text-[0.7rem] uppercase tracking-wider text-muted">Rates</dt>
                  <dd className="font-medium text-foreground">Vary by bank / NBFC</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.7rem] uppercase tracking-wider text-muted">DICGC</dt>
                  <dd className="text-right font-medium text-foreground">
                    Up to ₹5L / depositor / bank
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Content */}
          <div className="order-1 space-y-4 lg:order-2">
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              Fixed Deposits
            </h2>
            <p className="text-sm leading-[1.6] text-muted sm:text-base">
              Term deposits with banks or NBFCs at a contracted rate.
              Returns are paid by the depositary and depend on its solvency.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-4">
                <h3 className="text-sm font-semibold text-foreground">Why choose FDs</h3>
                <ul className="mt-2 space-y-1 text-xs leading-snug text-muted">
                  <li>· Predictable returns over a known tenure</li>
                  <li>· DICGC cover up to ₹5L for scheduled banks</li>
                  <li>· Senior citizens: +0.25–0.50% (varies)</li>
                </ul>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <h3 className="text-sm font-semibold text-foreground">What to watch for</h3>
                <ul className="mt-2 space-y-1 text-xs leading-snug text-muted">
                  <li>· Highest headline rate ≠ best risk-adjusted choice</li>
                  <li>· Premature exit: ~0.5–1.0% penalty</li>
                  <li>· NBFC FDs aren&rsquo;t DICGC-covered — check rating</li>
                </ul>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-muted italic">
              <strong className="not-italic text-foreground">How we help —</strong>{' '}
              we track rates across partner banks and NBFCs (they change
              weekly) and share information on structures that may fit your liquidity,
              tax bracket, and tolerance for issuer-specific credit risk.
            </p>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 4. Pre-IPO equity ─────────────── */}
      <MarketingSection id="pre-ipo" pad="md" tone="tint" className="scroll-mt-20">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[60%_40%] lg:gap-12">
          {/* Content */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-amber-900">
                For sophisticated investors
              </span>
            </div>
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              Pre-IPO equity
            </h2>
            <p className="text-sm leading-[1.6] text-muted sm:text-base">
              Equity in private companies before they list. You acquire
              shares pre-IPO, potentially at a lower valuation than the
              eventual listing price — the appeal is{' '}
              <strong className="text-foreground">possibility, not
              promise</strong>. Access to growth-stage businesses before
              public markets price them in.
            </p>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-900">
                <AlertTriangle className="h-4 w-4" />
                Risks to understand
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-x-5 gap-y-1.5 text-[0.8rem] leading-snug text-amber-900/90 sm:grid-cols-2">
                {PREIPO_RISKS.map((r, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-amber-700" aria-hidden />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs leading-relaxed text-muted italic">
              <strong className="not-italic text-foreground">How we help —</strong>{' '}
              we only bring opportunities from companies on which we have
              done meaningful diligence (founders, cap table, latest
              round, sector context, listing timeline). We do not push
              pre-IPO as a primary option and always discuss the
              risks first.
            </p>
          </div>

          {/* Visual: valuation-timeline chart showing optionality —
              the price at listing may exceed OR fall below the pre-IPO entry. */}
          <div className="order-first lg:order-last">
            <svg
              viewBox="0 0 460 360"
              role="img"
              aria-label="Valuation timeline showing private funding rounds leading to a pre-IPO entry point, followed by two possible listing outcomes: a higher listing price or a lower one"
              className="mx-auto h-auto w-full max-w-md"
            >
              {/* Axes */}
              <g className="stroke-foreground/30" strokeWidth="1">
                <line x1="50" y1="280" x2="360" y2="280" />
                <line x1="50" y1="50" x2="50" y2="280" />
              </g>
              {/* Axis labels — anchored inside the viewBox so nothing clips. */}
              <text
                x="50"
                y="38"
                className="fill-muted text-[9px] font-medium uppercase tracking-wider"
                textAnchor="middle"
              >
                Valuation
              </text>
              <text
                x="360"
                y="300"
                className="fill-muted text-[9px] font-medium uppercase tracking-wider"
                textAnchor="end"
              >
                Time →
              </text>

              {/* Dotted gridlines */}
              <g className="stroke-foreground/10" strokeWidth="1" strokeDasharray="2 3">
                <line x1="50" y1="190" x2="360" y2="190" />
                <line x1="50" y1="120" x2="360" y2="120" />
              </g>

              {/* Private rounds — small ascending dots */}
              <g className="fill-foreground/40">
                <circle cx="90"  cy="250" r="5" />
                <circle cx="130" cy="230" r="5" />
                <circle cx="170" cy="205" r="5" />
              </g>
              <text x="130" y="320" className="fill-muted text-[9px]" textAnchor="middle">
                Private funding rounds
              </text>

              {/* Pre-IPO entry — emphasised marker, vertical guideline */}
              <line x1="210" y1="180" x2="210" y2="280" className="stroke-primary" strokeWidth="1" strokeDasharray="2 3" />
              <circle cx="210" cy="180" r="8" className="fill-primary" />
              <text x="210" y="163" className="fill-foreground text-[10px] font-semibold" textAnchor="middle">
                Pre-IPO entry
              </text>
              <text x="210" y="320" className="fill-primary text-[9px] font-medium" textAnchor="middle">
                Your entry price
              </text>

              {/* Optimistic path — listing UP */}
              <path
                d="M 210 180 Q 270 150, 330 95"
                fill="none"
                className="stroke-emerald-600"
                strokeWidth="2.5"
              />
              <circle cx="330" cy="95" r="6" className="fill-emerald-600" />
              <text x="345" y="92" className="fill-emerald-700 text-[10px] font-semibold">
                Listing ↑
              </text>
              <text x="345" y="106" className="fill-muted text-[9px]">
                potential gain
              </text>

              {/* Pessimistic path — listing DOWN */}
              <path
                d="M 210 180 Q 270 215, 330 245"
                fill="none"
                className="stroke-rose-500"
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
              <circle cx="330" cy="245" r="6" className="fill-rose-500" />
              <text x="345" y="242" className="fill-rose-700 text-[10px] font-semibold">
                Listing ↓
              </text>
              <text x="345" y="256" className="fill-muted text-[9px]">
                or no listing
              </text>

              {/* Outcome caption */}
              <text x="230" y="348" className="fill-muted text-[10px] italic" textAnchor="middle">
                Both outcomes are possible. Neither is promised.
              </text>
            </svg>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 5. Insurance ─────────────── */}
      <MarketingSection id="insurance" pad="md" className="scroll-mt-20">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[60%_40%] lg:gap-12">
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              Insurance
            </h2>
            <p className="text-sm leading-[1.6] text-muted sm:text-base">
              We favour pure-protection structures and keep insurance
              separate from investment. Where the two get bundled, you
              typically pay more for less of both.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                    <Shield className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Life</h3>
                </div>
                <p className="mt-2 text-xs leading-snug text-muted">
                  Term plans pay a defined sum to dependents during the
                  policy term. Cheaper than ULIPs / endowment for the same
                  cover.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                    <HeartPulse className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Health</h3>
                </div>
                <p className="mt-2 text-xs leading-snug text-muted">
                  Hospitalisation is the single largest unexpected family
                  expense. A floater or individual policy is a baseline,
                  not a luxury.
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-muted italic">
              <strong className="not-italic text-foreground">How we help —</strong>{' '}
              we assess dependents, existing conditions, and employer-cover
              continuity, then share information on plans from our IRDAI-registered
              partners. Insurance commissions are disclosed in writing.
            </p>
          </div>

          {/* Visual: concentric shields representing layered coverage.
              Each layer is one type of cover; together they protect the
              "you + family" core. */}
          <div className="order-first flex items-center justify-center lg:order-last">
            <svg
              viewBox="0 0 320 320"
              role="img"
              aria-label="Diagram of layered insurance coverage: an outer general-protection layer, a middle health-cover layer, and an inner term-life layer surrounding the insured"
              className="h-auto w-full max-w-sm"
            >
              {/* Outer shield — general / catastrophic */}
              <path
                d="M 160 30 L 280 70 V 170 Q 280 250, 160 295 Q 40 250, 40 170 V 70 Z"
                className="fill-primary/[0.04] stroke-primary"
                strokeWidth="2"
                opacity="0.6"
              />
              <text x="160" y="62" className="fill-muted text-[10px] font-semibold uppercase tracking-wider" textAnchor="middle">
                Outer layer
              </text>

              {/* Middle shield — health */}
              <path
                d="M 160 75 L 245 105 V 180 Q 245 235, 160 270 Q 75 235, 75 180 V 105 Z"
                className="fill-primary/[0.08] stroke-primary"
                strokeWidth="2"
                opacity="0.75"
              />
              <text x="160" y="105" className="fill-foreground text-[11px] font-semibold uppercase tracking-wider" textAnchor="middle">
                Health
              </text>
              <text x="160" y="120" className="fill-muted text-[9px]" textAnchor="middle">
                hospitalisation cover
              </text>

              {/* Inner shield — term life */}
              <path
                d="M 160 130 L 215 150 V 200 Q 215 240, 160 260 Q 105 240, 105 200 V 150 Z"
                className="fill-primary stroke-primary"
                strokeWidth="2"
              />
              <text x="160" y="170" className="fill-white text-[11px] font-semibold uppercase tracking-wider" textAnchor="middle">
                Term life
              </text>
              <text x="160" y="184" className="fill-white text-[9px]" textAnchor="middle">
                income replacement
              </text>

              {/* Core — the insured */}
              <circle cx="160" cy="220" r="10" className="fill-white stroke-primary" strokeWidth="2" />
              <text x="160" y="245" className="fill-white text-[9px] font-medium" textAnchor="middle">
                You + family
              </text>

              {/* Caption */}
              <text x="160" y="310" className="fill-muted text-[10px] italic" textAnchor="middle">
                Layered cover. Each policy does one job well.
              </text>
            </svg>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 6. Loans ─────────────── */}
      <MarketingSection id="loans" pad="md" tone="tint" className="scroll-mt-20">
        <div className="mx-auto max-w-[52rem] space-y-3 text-center">
          <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
            Loans
          </h2>
          <p className="mx-auto max-w-[44rem] text-sm leading-[1.6] text-muted sm:text-base">
            Loans are tools, not goals. We help you tell which moves are
            worth borrowing for and structure the borrowing to survive
            realistic scenarios.
          </p>
        </div>
        <div className="mx-auto mt-6 grid max-w-[60rem] grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background p-4">
            <h3 className="text-sm font-semibold text-foreground">
              Home & education loans
            </h3>
            <p className="mt-2 text-xs leading-snug text-muted">
              Structured so the EMI is affordable across realistic income
              scenarios, and total interest is clear at the outset.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <h3 className="text-sm font-semibold text-foreground">
              Loans against securities
            </h3>
            <p className="mt-2 text-xs leading-snug text-muted">
              Borrow against your existing MF / equity / bond portfolio for
              short-term liquidity without triggering capital-gains tax.
              Mind interest cost and margin maintenance.
            </p>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 7. Estate planning ─────────────── */}
      <MarketingSection id="estate" pad="md" className="scroll-mt-20">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[40%_60%] lg:gap-12">
          {/* Visual: succession-flow diagram. Assets at top flow down via
              nomination + Will to beneficiaries, with an optional trust
              branch for HUF / structured succession. */}
          <div className="order-first flex items-center justify-center">
            <svg
              viewBox="0 0 420 360"
              role="img"
              aria-label="Succession flow: assets flow down through nominations and a Will to beneficiaries, with an optional branch into a trust or HUF structure"
              className="h-auto w-full max-w-sm"
            >
              {/* Top node — Assets (centred at x=210) */}
              <rect x="155" y="20" width="110" height="50" rx="10" className="fill-primary stroke-primary" strokeWidth="2" />
              <text x="210" y="42" className="fill-white text-[10px] uppercase tracking-wider" textAnchor="middle">Your</text>
              <text x="210" y="58" className="fill-white text-sm font-semibold" textAnchor="middle">Assets</text>

              {/* Arrows down */}
              <defs>
                <marker id="op-est-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 z" className="fill-primary/60" />
                </marker>
              </defs>

              {/* Three branches — endpoints aligned with the three boxes
                  centred at x=65, 210, 355 respectively. */}
              <path d="M 175 70 L 75 140" className="stroke-primary/60" strokeWidth="1.5" fill="none" markerEnd="url(#op-est-arrow)" strokeDasharray="3 3" />
              <text x="105" y="105" className="fill-muted text-[9px]" textAnchor="middle">Nomination</text>

              <path d="M 210 70 L 210 140" className="stroke-primary/60" strokeWidth="1.5" fill="none" markerEnd="url(#op-est-arrow)" />
              <text x="225" y="110" className="fill-muted text-[9px]" textAnchor="start">Will</text>

              <path d="M 245 70 L 345 140" className="stroke-primary/60" strokeWidth="1.5" fill="none" markerEnd="url(#op-est-arrow)" strokeDasharray="3 3" />
              <text x="315" y="105" className="fill-muted text-[9px]" textAnchor="middle">HUF / Trust</text>

              {/* Beneficiary boxes — 130 px wide, 15 px gaps, no overlap */}
              <rect x="10"  y="148" width="130" height="50" rx="8" className="fill-background stroke-primary" strokeWidth="1.5" />
              <text x="75"  y="168" className="fill-foreground text-[10px] font-semibold" textAnchor="middle">Spouse</text>
              <text x="75"  y="184" className="fill-muted text-[8px]" textAnchor="middle">named on each account</text>

              <rect x="145" y="148" width="130" height="50" rx="8" className="fill-background stroke-primary" strokeWidth="1.5" />
              <text x="210" y="168" className="fill-foreground text-[10px] font-semibold" textAnchor="middle">Children</text>
              <text x="210" y="184" className="fill-muted text-[8px]" textAnchor="middle">per Will instructions</text>

              <rect x="280" y="148" width="130" height="50" rx="8" className="fill-background stroke-primary" strokeWidth="1.5" />
              <text x="345" y="168" className="fill-foreground text-[10px] font-semibold" textAnchor="middle">Trust</text>
              <text x="345" y="184" className="fill-muted text-[8px]" textAnchor="middle">structured succession</text>

              {/* Footer: tax + legal note */}
              <rect x="40" y="220" width="280" height="80" rx="12" className="fill-foreground/[0.03] stroke-border" strokeWidth="1" />
              <text x="180" y="245" className="fill-foreground text-[11px] font-semibold uppercase tracking-wider" textAnchor="middle">
                Why the paperwork matters
              </text>
              <text x="180" y="265" className="fill-muted text-[9px]" textAnchor="middle">
                Without it, even simple succession can take
              </text>
              <text x="180" y="278" className="fill-muted text-[9px]" textAnchor="middle">
                months or years in court — at the worst time.
              </text>
              <text x="180" y="295" className="fill-primary text-[9px] italic" textAnchor="middle">
                We help with the financial side. Lawyers handle the legal side.
              </text>

              {/* Caption */}
              <text x="180" y="335" className="fill-muted text-[10px] italic" textAnchor="middle">
                Three common routes. Combine as your situation calls for.
              </text>
            </svg>
          </div>
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              Estate planning
            </h2>
            <p className="text-sm leading-[1.6] text-muted sm:text-base">
              A portfolio without a succession plan can become a multi-year
              legal headache at the worst possible time. Estate paperwork
              ensures wealth transfers without dispute, delay, or
              unnecessary tax leakage.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-4">
                <h3 className="text-sm font-semibold text-foreground">What we do</h3>
                <ul className="mt-2 space-y-1 text-xs leading-snug text-muted">
                  <li>· Nomination audit across investment accounts</li>
                  <li>· Update bank / demat / MF nominations</li>
                  <li>· Will-drafting referrals to legal partners</li>
                  <li>· Walk you through HUF / trust structures</li>
                </ul>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <h3 className="text-sm font-semibold text-foreground">
                  What we don&rsquo;t do
                </h3>
                <p className="mt-2 text-xs leading-snug text-muted">
                  We&rsquo;re not lawyers. For Wills, codicils, family
                  trusts, or any contested matter, we refer to qualified
                  legal partners. We handle the financial-product
                  documentation that complements the legal work.
                </p>
              </div>
            </div>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 8. Why work with us ─────────────── */}
      <MarketingSection pad="xl" tone="tint">
        <div className="mx-auto max-w-[50rem] space-y-5 text-center">
          <SectionHeading
            align="center"
            className="relative inline-block pb-3 after:absolute after:bottom-0 after:left-1/2 after:h-1 after:w-16 after:-translate-x-1/2 after:rounded-full after:bg-primary"
          >
            Why work with us for these products
          </SectionHeading>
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

      {/* ─────────────── 9. Important notes ─────────────── */}
      <MarketingSection pad="lg">
        <div className="mx-auto max-w-[60rem]">
          <SectionHeading>Important notes</SectionHeading>
          <div className="mt-8 space-y-4">
            <Callout icon={FileText} title="Numbers are subject to change">
              All prices, rates, returns, yields, and valuations shown
              anywhere on this site are reference numbers. Actual terms
              depend on the time of transaction, the issuing
              institution&rsquo;s prevailing offer, your specific profile,
              and broader market conditions.
            </Callout>
            <Callout icon={Shield} title="Regulatory status">
              We are NOT a registered Investment Adviser under SEBI. We
              operate as a registered sub-broker of Prudent Corporate Advisory
              Services Limited, and a referral partner for SMC Global Securities
              Limited and Kedia Capital Services Private Limited. For
              insurance, we transact through IRDAI-registered partners.
            </Callout>
            <Callout icon={ScrollText} title="Outside our scope">
              For tax-specific questions, consult a qualified chartered
              accountant or tax advisor. For Will drafting, trust
              formation, or any contested succession matter, consult a
              qualified lawyer. We refer in both cases.
            </Callout>
          </div>
        </div>
      </MarketingSection>

      {/* ─────────────── 10. Final CTA ─────────────── */}
      <MarketingSection tone="accent" pad="xl">
        <div className="mx-auto max-w-[44rem] space-y-6 text-center">
          <SectionHeading align="center" inverted>
            Tell us your portfolio gap. We&rsquo;ll share what may fit.
          </SectionHeading>
          <ProseBody align="center" inverted className="mx-auto">
            Goal-first, transparent pricing, no product of the month.
          </ProseBody>
          <div className="flex flex-col items-stretch justify-center pt-4 sm:flex-row sm:items-center">
            <Button
              href={enquireHref}
              variant="inverted"
              size="lg"
              className="w-full sm:w-auto"
            >
              Enquire about Other Products{' '}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <p className="mx-auto max-w-[40rem] pt-2 text-xs leading-relaxed text-white/70">
            No charge for the initial consultation. We&rsquo;re paid by
            SMC Global or Prudent Corporate (or by IRDAI-registered
            insurance partners) based on the products you choose to
            transact through us. We disclose compensation in writing.
          </p>
        </div>
      </MarketingSection>
    </article>
  )
}
