import Link from 'next/link'

import { formatINR, formatPct } from '@/lib/format'
import { cn } from '@/lib/utils'

import { EnquireButton } from './EnquireButton'
import { FeaturedBadgeStrip } from './FeaturedBadgeStrip'
import { IndicativeValue } from './IndicativeValue'
import { TagPills } from './TagPills'

type Media = { url?: string | null; alt?: string | null }
type AMC =
  | string
  | number
  | (Record<string, unknown> & {
      id?: string | number
      name?: string
      shortName?: string
      logo?: Media | string
    })

type MF = Record<string, unknown> & {
  id?: string | number
  slug?: string
  schemeName?: string
  schemeCode?: string
  amc?: AMC | null
  amcNameCached?: string
  category?: string
  nav?: number
  navAsOf?: string | Date
  returns1Y?: number
  returns3Y?: number
  returns5Y?: number
  aum?: number
  expenseRatio?: number
  riskometer?: string
  shortPitch?: string
  tags?: unknown[]
  badges?: unknown[]
}

type Compliance =
  | (Record<string, unknown> & { amfiArn?: string })
  | null
  | undefined

const RISK_LABEL: Record<string, string> = {
  low: 'Low',
  low_to_moderate: 'Low to Moderate',
  moderate: 'Moderate',
  moderately_high: 'Moderately High',
  high: 'High',
  very_high: 'Very High',
}

const RISK_TONE: Record<string, string> = {
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  low_to_moderate: 'bg-blue-50 text-blue-700 border-blue-200',
  moderate: 'bg-amber-50 text-amber-700 border-amber-200',
  moderately_high: 'bg-orange-50 text-orange-700 border-orange-200',
  high: 'bg-red-50 text-red-700 border-red-200',
  very_high: 'bg-red-100 text-red-800 border-red-300',
}

const CATEGORY_SHORT: Record<string, string> = {
  equity_large_cap: 'Equity · Large Cap',
  equity_mid_cap: 'Equity · Mid Cap',
  equity_small_cap: 'Equity · Small Cap',
  equity_multi_cap: 'Equity · Multi Cap',
  equity_flexi_cap: 'Equity · Flexi Cap',
  equity_elss: 'Equity · ELSS',
  equity_sectoral: 'Equity · Sectoral',
  equity_thematic: 'Equity · Thematic',
  hybrid_aggressive: 'Hybrid · Aggressive',
  hybrid_balanced: 'Hybrid · Balanced',
  hybrid_conservative: 'Hybrid · Conservative',
  debt_liquid: 'Debt · Liquid',
  debt_short_duration: 'Debt · Short Duration',
  debt_medium_duration: 'Debt · Medium Duration',
  debt_long_duration: 'Debt · Long Duration',
  debt_corporate_bond: 'Debt · Corporate Bond',
  debt_gilt: 'Debt · Gilt',
  debt_credit_risk: 'Debt · Credit Risk',
  index_fund: 'Index Fund',
  etf: 'ETF',
  fund_of_funds: 'Fund of Funds',
  solution_oriented_retirement: 'Solution · Retirement',
  solution_oriented_children: "Solution · Children's",
}

const formatDate = (d: string | Date | undefined): string | undefined => {
  if (!d) return undefined
  const dt = new Date(d)
  if (Number.isNaN(dt.getTime())) return undefined
  return dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

const resolveAmc = (
  a: AMC | null | undefined,
  fallbackName?: string,
): { name: string; shortName?: string; logoUrl?: string } => {
  if (!a || typeof a === 'string' || typeof a === 'number') {
    return { name: fallbackName || '' }
  }
  const logo = a.logo
  let logoUrl: string | undefined
  if (logo && typeof logo === 'object' && (logo as Media).url) {
    logoUrl = (logo as Media).url ?? undefined
  }
  return {
    name: (a.name as string) || fallbackName || '',
    shortName: a.shortName as string | undefined,
    logoUrl,
  }
}

type Props = {
  mf: MF
  compliance?: Compliance
  variant?: 'listing' | 'featured' | 'detail-hero'
  className?: string
}

export function MFCard({ mf, compliance, variant = 'listing', className }: Props) {
  const amc = resolveAmc(mf.amc, mf.amcNameCached)
  const isHero = variant === 'detail-hero'
  const detailHref = mf.slug ? `/mutual-funds/${mf.slug}` : undefined
  const headlineCls = cn(
    'mt-0.5 block font-semibold leading-snug text-foreground',
    isHero ? 'text-2xl' : 'line-clamp-2 text-base',
    detailHref ? 'hover:text-primary' : '',
  )
  const navAsOf = formatDate(mf.navAsOf)
  const riskKey = mf.riskometer ?? ''
  const arnLine = compliance?.amfiArn
    ? `Distributed by Satyakii Finadvisors LLP, AMFI ARN ${compliance.amfiArn}.`
    : ''

  return (
    <article
      className={cn(
        'rounded-[var(--radius)] border border-border bg-background',
        isHero ? 'p-6 sm:p-8 shadow-sm' : 'p-5',
        className,
      )}
      data-variant={variant}
    >
      <div className="flex items-start gap-3">
        {amc.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={amc.logoUrl}
            alt={amc.name}
            className="h-10 w-10 flex-shrink-0 rounded border border-border object-contain"
          />
        ) : (
          <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded bg-primary/10 text-xs font-semibold text-primary">
            {(amc.shortName || amc.name).slice(0, 2).toUpperCase() || 'MF'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted">
            {amc.shortName || amc.name}
          </div>
          {detailHref ? (
            <Link href={detailHref} className={headlineCls}>
              {mf.schemeName ?? '—'}
            </Link>
          ) : (
            <div className={headlineCls}>{mf.schemeName ?? '—'}</div>
          )}
          {mf.category ? (
            <div className="mt-1 text-[0.7rem] uppercase tracking-wider text-muted">
              {CATEGORY_SHORT[mf.category] ?? mf.category}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {riskKey ? (
          <span
            className={cn(
              'inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide',
              RISK_TONE[riskKey] ?? 'border-border text-muted',
            )}
          >
            Risk: {RISK_LABEL[riskKey] ?? riskKey}
          </span>
        ) : null}
        <FeaturedBadgeStrip badges={mf.badges as never} />
        <TagPills tags={mf.tags as never} />
      </div>

      {mf.shortPitch ? (
        <p className="mt-3 line-clamp-2 text-sm text-muted">{mf.shortPitch}</p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-3 sm:grid-cols-4">
        <div>
          <div className="text-[0.6rem] uppercase tracking-wider text-muted">
            NAV
          </div>
          <div className="mt-0.5">
            <IndicativeValue
              value={mf.nav != null ? formatINR(mf.nav, { digits: 2 }) : '—'}
              prefix="₹"
              size="sm"
              marker="inline"
            />
          </div>
          {navAsOf ? (
            <div className="text-[0.6rem] text-muted">as of {navAsOf}</div>
          ) : null}
        </div>
        <div>
          <div className="text-[0.6rem] uppercase tracking-wider text-muted">
            1Y Return
          </div>
          <div className="mt-0.5">
            <IndicativeValue
              value={mf.returns1Y != null ? formatPct(mf.returns1Y, 1) : '—'}
              suffix="%"
              size="sm"
              marker="inline"
            />
          </div>
        </div>
        <div>
          <div className="text-[0.6rem] uppercase tracking-wider text-muted">
            3Y CAGR
          </div>
          <div className="mt-0.5">
            <IndicativeValue
              value={mf.returns3Y != null ? formatPct(mf.returns3Y, 1) : '—'}
              suffix="%"
              size="sm"
              marker="inline"
            />
          </div>
        </div>
        <div>
          <div className="text-[0.6rem] uppercase tracking-wider text-muted">
            AUM
          </div>
          <div className="mt-0.5">
            <IndicativeValue
              value={mf.aum != null ? formatINR(mf.aum) : '—'}
              suffix=" Cr"
              size="sm"
              marker="inline"
            />
          </div>
        </div>
      </div>

      {mf.expenseRatio != null ? (
        <div className="mt-3 text-xs text-muted">
          Expense Ratio{' '}
          <span className="font-semibold text-foreground">
            {formatPct(mf.expenseRatio, 2)}%
          </span>{' '}
          <span className="opacity-70">(indicative)</span>
        </div>
      ) : null}

      <p className="mt-3 text-[0.65rem] leading-snug text-muted">
        Historical figures shown are not indicative of future returns. Read all
        scheme-related documents carefully.
      </p>

      {isHero ? null : (
        <div className="mt-4">
          <EnquireButton productSlug={mf.slug} productType="mf" />
        </div>
      )}

      {arnLine ? (
        <p className="mt-3 text-[0.65rem] leading-relaxed text-muted">{arnLine}</p>
      ) : null}
    </article>
  )
}
