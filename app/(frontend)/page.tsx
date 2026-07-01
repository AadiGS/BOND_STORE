import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BookOpen,
  CalendarClock,
  Compass,
  FileText,
  History,
  Network,
  PhoneCall,
  Sparkles,
  Coins,
} from 'lucide-react'

import { HeroTrustStrip } from '@/components/home/HeroTrustStrip'
import { InsightCard } from '@/components/insights/InsightCard'
import { BondCard } from '@/components/product/BondCard'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import { getCompliance, queryBonds } from '@/lib/bonds-query'
import { queryInsights } from '@/lib/insights-query'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Satyakii Finadvisors LLP — Listed Bonds & Mutual Funds',
  description:
    'Independent advisory for listed bonds, mutual funds, and fixed-income solutions. Authorised Person of SMC Global and Prudent Corporate. Information-first, indicative pricing, enquiry-only.',
}

// Compact trust-strip stats. Indicative — sourced from internal CRM
// snapshots, not real-time market data, so HR3 doesn't apply (no rates/yields).
const TRUST_STATS = [
  { value: '₹150 Cr+', label: 'Cumulative transactions' },
  { value: '200+', label: 'MF Schemes' },
  { value: '500+', label: 'Families served' },
  { value: '20+', label: 'Years in practice' },
]

const PILLARS = [
  {
    icon: Coins,
    title: 'Listed Bonds',
    blurb:
      'Corporate, PSU, and sovereign-linked bonds listed on NSE / BSE. YTM, coupon schedules, and credit ratings on every card.',
    href: '/bonds',
    cta: 'Browse Bonds',
  },
  {
    icon: BarChart3,
    title: 'Mutual Funds',
    blurb:
      'Curated debt, hybrid, and equity schemes. AMC fact-sheets, expense ratios, and historical returns at a glance.',
    href: '/mutual-funds',
    cta: 'Explore MFs',
  },
  {
    icon: FileText,
    title: 'Other Products',
    blurb:
      'NPS, 54EC capital-gains bonds, sovereign gold bonds, and other fixed-income adjacent instruments worth knowing about.',
    href: '/products',
    cta: 'See Products',
  },
]

const VALUE_PROPS = [
  {
    icon: History,
    title: 'Two decades in fixed income',
    body: 'Saaransh has spent over 20 years deep in the bond and fixed income market. You’re talking to someone who has navigated multiple credit cycles, interest rate regimes, and regulatory shifts. Experience that doesn’t come from a chatbot or a junior associate.',
  },
  {
    icon: Network,
    title: 'Two principal brokers, broader access',
    body: 'We work as Authorised Person of both SMC Global Securities and Prudent Corporate Advisory Services. Most advisors are tied to one. We can show you opportunities and product lines across two regulated platforms, helping you compare honestly.',
  },
  {
    icon: Compass,
    title: 'Built around your goals, not our products',
    body: 'We start with what you’re trying to achieve: regular income, capital preservation, tax efficiency, wealth building. Then we recommend instruments that fit. No one-size-fits-all push, no product of the month.',
  },
  {
    icon: PhoneCall,
    title: 'Direct partner access',
    body: 'When you enquire, you reach Saaransh or a senior team member directly during business hours, not a call center. We answer your questions before, during, and after the transaction.',
  },
]

export default async function HomePage() {
  const settings = await getSiteSettings()
  const [bondsRes, insightsRes, compliance] = await Promise.all([
    queryBonds({ sort: 'featured', perPage: 3 }),
    // Skip the query entirely when insights are disabled — saves a roundtrip
    // and ensures the section can never render.
    settings.insightsEnabled
      ? queryInsights({ page: 1, perPage: 3 })
      : Promise.resolve({ docs: [], totalDocs: 0, totalPages: 1, page: 1, perPage: 3 }),
    getCompliance(),
  ])
  const featuredBonds = bondsRes.docs.slice(0, 3)
  const latestInsights = settings.insightsEnabled
    ? insightsRes.docs.slice(0, 3)
    : []

  return (
    <>
      {/* ───────────────────────── Hero ───────────────────────── */}
      <Section
        pad="lg"
        className="relative overflow-hidden bg-gradient-to-br from-primary/[0.08] via-background to-primary/[0.04]"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-primary/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-48 -left-32 h-[32rem] w-[32rem] rounded-full bg-primary/[0.08] blur-3xl"
        />

        <Container className="relative">
          {/* Two-column hero: text left, sample bond card preview right.
              The preview visually tells the brand story — listed-only,
              indicative-marked, rating-shown — better than any subhead. */}
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[55%_45%] lg:gap-16">
            <div>
              <span className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-primary/20 bg-primary/[0.06] px-3 py-1.5 text-[0.7rem] font-medium text-primary sm:rounded-full sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 flex-none" />
                <span>Authorised Person · SMC Global · Prudent Corporate</span>
              </span>
              <h1 className="mt-5 font-fraunces text-[2rem] font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl xl:text-[4.5rem]">
                Curated bonds & mutual funds.{' '}
                <span className="text-primary">Information you can act on.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-[1.6] text-muted sm:mt-6 sm:text-lg lg:text-xl">
                Browse a curated catalog of listed bonds and mutual funds.
                Share your goal, and a senior advisor handles pricing,
                paperwork, and execution end-to-end — so you get the right
                fit, not the loudest pitch.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Button href="/enquire" size="lg" className="w-full sm:w-auto">
                  Enquire Now <ArrowRight className="h-4 w-4" />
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
              {settings.insightsEnabled ? (
                <div className="mt-3">
                  <Link
                    href="/insights"
                    className="text-sm font-medium text-muted underline-offset-4 hover:text-primary hover:underline"
                  >
                    Read our research →
                  </Link>
                </div>
              ) : null}
            </div>

            {/* Right: stylised "indicative bond card" preview as inline SVG.
                Mirrors what the actual product cards look like on /bonds, in
                miniature, with the indicative-pill prominently featured —
                the brand's HR3 stance made literal. */}
            <div className="w-full">
              <div className="relative mx-auto max-w-md">
                {/* Floating accent blobs behind the card */}
                <div
                  aria-hidden
                  className="absolute -left-6 -top-6 -z-10 h-32 w-32 rounded-full bg-primary/[0.12] blur-2xl"
                />
                <div
                  aria-hidden
                  className="absolute -bottom-6 -right-6 -z-10 h-28 w-28 rounded-full bg-primary/[0.08] blur-2xl"
                />
                <svg
                  viewBox="0 0 400 460"
                  role="img"
                  aria-label="Illustrative preview of a listed bond card showing issuer name, indicative yield-to-maturity marked as INDICATIVE, credit rating, and a sample yield-vs-tenure trajectory"
                  className="h-auto w-full drop-shadow-xl"
                >
                  {/* Card body */}
                  <rect
                    x="10"
                    y="10"
                    width="380"
                    height="440"
                    rx="20"
                    className="fill-background stroke-border"
                    strokeWidth="1.5"
                  />

                  {/* Header strip */}
                  <rect
                    x="10"
                    y="10"
                    width="380"
                    height="6"
                    rx="3"
                    className="fill-primary"
                  />

                  {/* Issuer + rating row */}
                  <text
                    x="32"
                    y="50"
                    className="fill-foreground text-[15px] font-semibold"
                  >
                    Indicative Issuer Ltd
                  </text>
                  <text x="32" y="68" className="fill-muted text-[10px]">
                    Series VIII NCD · Listed (NSE / BSE)
                  </text>
                  <g transform="translate(284, 34)">
                    <rect width="84" height="24" rx="8" className="fill-primary/[0.08] stroke-primary" strokeWidth="1" />
                    <text
                      x="42"
                      y="16"
                      className="fill-primary text-[10px] font-bold"
                      textAnchor="middle"
                    >
                      AAA / Stable
                    </text>
                  </g>

                  {/* Divider */}
                  <line x1="32" y1="90" x2="368" y2="90" className="stroke-border" strokeWidth="1" />

                  {/* YTM block — the hero metric. Tiny "indicative" hint
                      below value satisfies HR3 for the illustrated card. */}
                  <text x="32" y="118" className="fill-muted text-[10px] uppercase tracking-wider">
                    YTM
                  </text>
                  <text x="32" y="156" className="fill-primary font-fraunces text-[38px] font-bold">
                    9.25
                  </text>
                  <text x="118" y="156" className="fill-primary text-[18px] font-semibold">
                    %
                  </text>
                  <text x="138" y="156" className="fill-muted text-[11px]">
                    p.a.
                  </text>
                  <text x="32" y="178" className="fill-muted/70 text-[9px] italic">
                    · indicative
                  </text>

                  {/* Sub-metrics row */}
                  <g transform="translate(220, 115)">
                    <text className="fill-muted text-[9px] uppercase tracking-wider">COUPON</text>
                    <text y="20" className="fill-foreground text-[14px] font-semibold">9.00%</text>
                  </g>
                  <g transform="translate(290, 115)">
                    <text className="fill-muted text-[9px] uppercase tracking-wider">TENURE</text>
                    <text y="20" className="fill-foreground text-[14px] font-semibold">5y</text>
                  </g>
                  <g transform="translate(220, 165)">
                    <text className="fill-muted text-[9px] uppercase tracking-wider">PAYOUT</text>
                    <text y="20" className="fill-foreground text-[14px] font-semibold">Annual</text>
                  </g>
                  <g transform="translate(290, 165)">
                    <text className="fill-muted text-[9px] uppercase tracking-wider">FACE</text>
                    <text y="20" className="fill-foreground text-[14px] font-semibold">₹1,000</text>
                  </g>

                  {/* Divider */}
                  <line x1="32" y1="220" x2="368" y2="220" className="stroke-border" strokeWidth="1" />

                  {/* Yield trajectory mini-chart */}
                  <text x="32" y="245" className="fill-muted text-[10px] uppercase tracking-wider">
                    Tenure vs yield
                  </text>
                  <g transform="translate(32, 260)">
                    {/* Axes */}
                    <line x1="0" y1="100" x2="336" y2="100" className="stroke-foreground/30" strokeWidth="1" />
                    <line x1="0" y1="20" x2="0" y2="100" className="stroke-foreground/30" strokeWidth="1" />
                    {/* Gridline */}
                    <line x1="0" y1="60" x2="336" y2="60" className="stroke-foreground/10" strokeWidth="1" strokeDasharray="2 3" />
                    {/* Trajectory area */}
                    <path
                      d="M 0 80 L 70 70 L 140 50 L 210 40 L 280 30 L 336 25 L 336 100 L 0 100 Z"
                      className="fill-primary/10"
                    />
                    {/* Trajectory line */}
                    <path
                      d="M 0 80 L 70 70 L 140 50 L 210 40 L 280 30 L 336 25"
                      className="stroke-primary"
                      strokeWidth="2"
                      fill="none"
                    />
                    {/* Endpoint marker */}
                    <circle cx="336" cy="25" r="4" className="fill-primary" />
                    {/* X-axis labels */}
                    <text x="0" y="115" className="fill-muted text-[8px]" textAnchor="start">1y</text>
                    <text x="168" y="115" className="fill-muted text-[8px]" textAnchor="middle">3y</text>
                    <text x="336" y="115" className="fill-muted text-[8px]" textAnchor="end">5y</text>
                  </g>

                  {/* CTA row at bottom */}
                  <rect
                    x="32"
                    y="400"
                    width="200"
                    height="34"
                    rx="8"
                    className="fill-primary"
                  />
                  <text
                    x="132"
                    y="421"
                    className="fill-white text-[12px] font-semibold"
                    textAnchor="middle"
                  >
                    Enquire Now
                  </text>
                  <rect
                    x="244"
                    y="400"
                    width="124"
                    height="34"
                    rx="8"
                    className="fill-background stroke-border"
                    strokeWidth="1"
                  />
                  <text
                    x="306"
                    y="421"
                    className="fill-foreground text-[12px] font-medium"
                    textAnchor="middle"
                  >
                    Compare
                  </text>
                </svg>
                {/* Caption */}
                <p className="mt-4 text-center text-xs italic text-muted">
                  Illustrative card.
                </p>
              </div>
            </div>
          </div>

          {/* Trust strip — full container width, count-up on scroll-in. */}
          <HeroTrustStrip
            stats={TRUST_STATS}
            className="mt-16 border-t border-border/60 pt-8"
          />
        </Container>
      </Section>

      {/* ───────────────────────── Three pillars ───────────────────────── */}
      <Section pad="lg">
        <Container>
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold sm:text-4xl">
              What we cover
            </h2>
            <p className="mt-3 text-muted">
              Three product categories evaluated with consistent transparency.
		Review the numbers and decide your next move.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {PILLARS.map((p) => {
              const Icon = p.icon
              return (
                <Link
                  key={p.title}
                  href={p.href}
                  className="group relative flex flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-background p-6 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/[0.08] text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold">{p.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted">{p.blurb}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                    {p.cta}
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </Link>
              )
            })}
          </div>
        </Container>
      </Section>

      {/* ───────────────────────── Why-Bonds spotlight ─────────────────────────
          Drives first-time visitors to the /why-bonds guide before they
          attempt to evaluate individual listings. Placed deliberately
          ahead of "Featured listings" so a confused visitor lands on the
          plain-English explainer first. */}
      <Section pad="lg" className="relative overflow-hidden bg-primary text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-white/[0.06] blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-white/[0.04] blur-3xl"
        />
        <Container className="relative">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white sm:text-xs">
                <BookOpen className="h-3.5 w-3.5" />
                New to bonds?
              </span>
              <h2 className="mt-5 font-fraunces text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.75rem]">
                Read this before you scroll the catalog.
              </h2>
              <p className="mt-4 text-base leading-[1.65] text-white/85 sm:mt-5 sm:text-lg">
                A plain-English guide to listed bonds in India — what YTM
                actually means, how credit ratings work, the risks no
                spreadsheet shows, and which type of bond fits which goal.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Button
                  href="/why-bonds"
                  variant="inverted"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Read the Why-Bonds guide <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  href="/bonds"
                  size="lg"
                  className="w-full border-white/40 bg-transparent text-white hover:bg-white/10 sm:w-auto"
                >
                  Skip ahead — browse bonds
                </Button>
              </div>
            </div>

            {/* Right: stacked concept "chips" — preview of what the guide covers */}
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  icon: CalendarClock,
                  title: 'Defined cashflow',
                  body: 'Coupons on a contracted schedule, face value at maturity.',
                },
                {
                  icon: Coins,
                  title: 'A real yield to evaluate',
                  body: 'A yield-to-maturity you can compute on the day you buy.',
                },
                {
                  icon: BadgeCheck,
                  title: 'Credit ratings, explained',
                  body: 'What AAA, AA+, and the outlook actually tell you.',
                },
                {
                  icon: Sparkles,
                  title: 'Listed only, always',
                  body: 'NSE / BSE listed paper. No unlisted private placements.',
                },
              ].map((chip) => {
                const Icon = chip.icon
                return (
                  <li
                    key={chip.title}
                    className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-sm transition hover:border-white/30 hover:bg-white/[0.1]"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-white">
                      {chip.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/75">
                      {chip.body}
                    </p>
                  </li>
                )
              })}
            </ul>
          </div>
        </Container>
      </Section>

      {/* ───────────────────────── Featured bonds ───────────────────────── */}
      {featuredBonds.length > 0 ? (
        <Section pad="lg" className="bg-foreground/[0.02]">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold sm:text-4xl">
                  Featured listings
                </h2>
                <p className="mt-3 text-muted">
                  A hand-picked snapshot, sourced as of the previous trading
                  day. Click into any card for the full cashflow breakdown.
                </p>
              </div>
              <Link
                href="/bonds"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                See all bonds <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredBonds.map((bond) => (
                <BondCard
                  key={String(bond.id)}
                  bond={bond}
                  compliance={compliance}
                  variant="featured"
                />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}

      {/* ───────────────────────── Principle (rhythm break) ─────────────────────────
          Reframed from a self-attributed pull-quote (which looked like a
          fake testimonial) into a clearly-labelled statement of approach.
          When real client testimonials are available, swap this section
          for a testimonial component. */}
      <Section pad="md">
        <Container size="medium">
          <div className="relative rounded-2xl border-l-4 border-primary bg-foreground/[0.02] px-6 py-6 sm:px-8 sm:py-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              How we think
            </p>
            <p className="mt-3 font-fraunces text-xl leading-relaxed text-foreground sm:text-2xl">
              Most investing mistakes happen at fund or bond{' '}
              <em>selection</em>, not at category. That&rsquo;s where we
              spend our time.
            </p>
          </div>
        </Container>
      </Section>

      {/* ───────────────────────── Why us ───────────────────────── */}
      <Section pad="lg" className="bg-foreground/[0.025]">
        <Container>
          <div className="mx-auto max-w-[50rem] text-center">
           
            <h2 className="relative mt-3 inline-block pb-3 text-3xl font-bold leading-tight tracking-tight after:absolute after:bottom-0 after:left-1/2 after:h-1 after:w-16 after:-translate-x-1/2 after:rounded-full after:bg-primary sm:text-4xl">
              Why investors choose Satyakii
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-[1.7] text-muted sm:text-lg">
              Plain rules, defensible numbers, and a team that&rsquo;s done
              this for two decades.
            </p>
          </div>
          <div className="mx-auto mt-12 grid max-w-[60rem] gap-6 sm:grid-cols-2">
            {VALUE_PROPS.map((v) => {
              const Icon = v.icon
              return (
                <div
                  key={v.title}
                  className="group flex flex-col gap-3 rounded-2xl border border-border bg-background p-6 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/[0.08] text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {v.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">
                    {v.body}
                  </p>
                </div>
              )
            })}
          </div>
        </Container>
      </Section>

      {/* ───────────────────────── Latest insights ───────────────────────── */}
      {latestInsights.length > 0 ? (
        <Section pad="lg" className="bg-foreground/[0.02]">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold sm:text-4xl">
                  From our research desk
                </h2>
                <p className="mt-3 text-muted">
                  Plain-language explainers on the products we list, the rules
                  that shape them, and the math behind the numbers.
                </p>
              </div>
              <Link
                href="/insights"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                All insights <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {latestInsights.map((insight) => (
                <InsightCard
                  key={String(insight.id ?? insight.slug)}
                  insight={insight}
                />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}

      {/* ───────────────────────── Closing CTA ───────────────────────── */}
      <Section pad="lg">
        <Container size="medium">
          <div className="relative overflow-hidden rounded-[calc(var(--radius)*1.5)] border border-primary/20 bg-primary p-6 text-white sm:p-10 lg:p-14">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/[0.08] blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/[0.05] blur-3xl"
            />
            <div className="relative max-w-2xl">
              <h2 className="text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">
                Have a specific bond in mind?
              </h2>
              <p className="mt-3 text-sm text-white/80 sm:text-base">
                Tell us the ISIN or share your goals — we&rsquo;ll send you a
                curated shortlist with the YTM, credit rating, and next
                coupon date.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button
                  href="/enquire"
                  variant="inverted"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Enquire Now <ArrowRight className="h-4 w-4" />
                </Button>
                {settings.insightsEnabled ? (
                  <Button
                    href="/insights"
                    size="lg"
                    className="w-full border-white/40 bg-transparent text-white hover:bg-white/10 sm:w-auto"
                  >
                    Read our research
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
