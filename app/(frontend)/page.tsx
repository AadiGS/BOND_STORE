import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Coins,
  FileText,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'

import { HeroTrustStrip } from '@/components/home/HeroTrustStrip'
import { InsightCard } from '@/components/insights/InsightCard'
import { BondCard } from '@/components/product/BondCard'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import { getCompliance, queryBonds } from '@/lib/bonds-query'
import { queryInsights } from '@/lib/insights-query'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Satyakii Finadvisors LLP — Listed Bonds & Mutual Funds',
  description:
    'Independent advisory for listed bonds, mutual funds, and fixed-income solutions. Authorised Person of SMC Global and Prudent Corporate. Information-first, indicative pricing, enquiry-only.',
}

// Compact trust-strip stats. Indicative — sourced from internal CRM
// snapshots, not real-time market data, so HR3 doesn't apply (no rates/yields).
const TRUST_STATS = [
  { value: '50+', label: 'Listed Bonds' },
  { value: '200+', label: 'MF Schemes' },
  { value: '500+', label: 'Families served' },
  { value: '20+', label: 'Years in practice' },
]

const PILLARS = [
  {
    icon: Coins,
    title: 'Listed Bonds',
    blurb:
      'Corporate, PSU, and sovereign-linked bonds listed on NSE / BSE. Indicative YTM, coupon schedules, and credit ratings on every card.',
    href: '/bonds',
    cta: 'Browse Bonds',
  },
  {
    icon: BarChart3,
    title: 'Mutual Funds',
    blurb:
      'Curated debt, hybrid, and equity schemes. AMC fact-sheets, expense ratios, and indicative yield ranges where applicable.',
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
    icon: ShieldCheck,
    title: 'Listed-only universe',
    body: 'We only surface instruments listed on NSE / BSE. No unlisted private placements, no exotic structures sold as "safe yield".',
  },
  {
    icon: Sparkles,
    title: 'Indicative, not promised',
    body: 'Every yield, coupon, and price you see is marked indicative — sourced from the previous trading day. We never quote returns as guaranteed.',
  },
  {
    icon: TrendingUp,
    title: 'Information first',
    body: 'No transactions on this site. You research, you enquire, you transact offline through the principal broker. We get paid the same regardless of which product you choose.',
  },
  {
    icon: CheckCircle2,
    title: '20+ years in fixed income',
    body: 'Authorised Person of SMC Global Securities and Prudent Corporate Advisory Services. Two principal brokers means two layers of regulatory oversight.',
  },
]

export default async function HomePage() {
  const [bondsRes, insightsRes, compliance] = await Promise.all([
    queryBonds({ sort: 'featured', perPage: 3 }),
    queryInsights({ page: 1, perPage: 3 }),
    getCompliance(),
  ])
  const featuredBonds = bondsRes.docs.slice(0, 3)
  const latestInsights = insightsRes.docs.slice(0, 3)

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
          <div className="max-w-4xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Authorised Person · SMC Global · Prudent Corporate
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.1] text-foreground sm:text-5xl lg:text-6xl">
              Curated bonds & mutual funds.{' '}
              <span className="text-primary">Information you can act on.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted">
              Listed offerings only, indicative pricing always, and a human you
              can actually talk to before deciding. No transactions on site —
              browse, enquire, and we&rsquo;ll take it offline.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button href="/enquire" size="lg">
                Enquire Now <ArrowRight className="h-4 w-4" />
              </Button>
              <Button href="/bonds" variant="outline" size="lg">
                Browse Bonds
              </Button>
            </div>
            <div className="mt-3">
              <Link
                href="/insights"
                className="text-sm font-medium text-muted underline-offset-4 hover:text-primary hover:underline"
              >
                Read our research →
              </Link>
            </div>
          </div>

          {/* Trust strip — full container width, count-up on scroll-in. */}
          <HeroTrustStrip
            stats={TRUST_STATS}
            className="mt-12 border-t border-border/60 pt-8"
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
              Three product families, one consistent approach: surface the
              numbers, mark them indicative, let you decide.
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
                  A hand-picked snapshot. Indicative numbers as of the previous
                  trading day. Click into any card for the full cashflow
                  breakdown.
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

      {/* ───────────────────────── Why us ───────────────────────── */}
      <Section pad="lg">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="text-3xl font-semibold sm:text-4xl">
                Why investors choose Satyakii
              </h2>
              <p className="mt-3 text-muted">
                Plain rules, defensible numbers, and a team that&rsquo;s done
                this for two decades.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {VALUE_PROPS.map((v) => {
                const Icon = v.icon
                return (
                  <div
                    key={v.title}
                    className="rounded-[var(--radius)] border border-border bg-background p-5"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/[0.08] text-primary">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold">
                      {v.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {v.body}
                    </p>
                  </div>
                )
              })}
            </div>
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
          <div className="relative overflow-hidden rounded-[calc(var(--radius)*1.5)] border border-primary/20 bg-primary p-10 text-white sm:p-14">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/[0.08] blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/[0.05] blur-3xl"
            />
            <div className="relative max-w-2xl">
              <h2 className="text-3xl font-semibold leading-tight sm:text-4xl">
                Have a specific bond in mind?
              </h2>
              <p className="mt-3 text-white/80">
                Tell us the ISIN or share your goals — we&rsquo;ll send you a
                curated shortlist with indicative YTM, credit rating, and the
                next coupon date.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button href="/enquire" variant="inverted" size="lg">
                  Enquire Now <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  href="/insights"
                  size="lg"
                  className="border-white/40 bg-transparent text-white hover:bg-white/10"
                >
                  Read our research
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
