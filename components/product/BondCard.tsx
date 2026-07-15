import { Calendar, Coins, Shield, Wallet } from 'lucide-react'
import Link from 'next/link'

import {
  compoundingLabel,
  couponDisplay,
  formatINR,
  formatMonthYear,
  formatPct,
  formatTenure,
  payoutLabel,
  securityLabel,
} from '@/lib/format'
import { cn } from '@/lib/utils'

import { AddToCompareButton } from './AddToCompareButton'
import { EnquireButton } from './EnquireButton'
import { FeaturedBadgeStrip } from './FeaturedBadgeStrip'
import { IndicativeValue } from './IndicativeValue'
import { ListingBadge } from './ListingBadge'
import { RatingBadge } from './RatingBadge'
import { TagPills } from './TagPills'

type Media = { url?: string | null; alt?: string | null }
type Issuer =
  | string
  | number
  | (Record<string, unknown> & {
      id?: string | number
      name?: string
      shortName?: string
      logo?: Media | string
    })

type Bond = Record<string, unknown> & {
  id?: string | number
  isin?: string
  displayName?: string
  slug?: string
  issuer?: Issuer | null
  issuerNameCached?: string
  listing?: string
  securityType?: string
  assetCoverRatio?: number
  payoutFrequency?: string
  payoutStructure?: string
  compoundingFrequency?: string
  couponRate?: number
  maturityValue?: number
  faceValue?: number
  minOrderQty?: number
  minOrderValue?: number
  pricePerBond?: number
  ytmComputed?: number | null
  currentYieldComputed?: number | null
  accruedInterestComputed?: number | null
  maturityDate?: string | Date
  tenureRemainingDays?: number
  creditRating?: string
  ratingAgency?: string
  ratingOutlook?: string
  bondCategory?: string
  shortPitch?: string
  cardSubtitleOverride?: string
  cardImage?: Media | string
  tags?: unknown[]
  badges?: unknown[]
}

type Compliance =
  | (Record<string, unknown> & {
      smcGlobal?: {
        enabled?: boolean
        legalName?: string
        sebiRegistrationNumber?: string
      }
      prudentCorporate?: {
        enabled?: boolean
        legalName?: string
        sebiRegistrationNumber?: string
      }
    })
  | null
  | undefined

type Props = {
  bond: Bond
  compliance?: Compliance
  variant?: 'listing' | 'featured' | 'detail-hero'
  className?: string
}

const resolveIssuer = (
  i: Bond['issuer'],
  fallbackName?: string,
): { name: string; shortName?: string; logoUrl?: string } => {
  if (!i || typeof i === 'string' || typeof i === 'number') {
    return { name: fallbackName || '' }
  }
  const logo = i.logo
  let logoUrl: string | undefined
  if (logo && typeof logo === 'object' && (logo as Media).url) {
    logoUrl = (logo as Media).url ?? undefined
  }
  return {
    name: (i.name as string) || fallbackName || '',
    shortName: i.shortName as string | undefined,
    logoUrl,
  }
}

/**
 * Pick the first enabled principal broker from Compliance for the per-card
 * compliance footnote. Falls back to generic phrasing if none configured.
 */
const principalLine = (compliance?: Compliance): string => {
  const principals: Array<{ name: string; reg?: string }> = []
  if (compliance?.smcGlobal?.enabled !== false && compliance?.smcGlobal?.legalName) {
    principals.push({
      name: compliance.smcGlobal.legalName,
      reg: compliance.smcGlobal.sebiRegistrationNumber,
    })
  }
  if (
    compliance?.prudentCorporate?.enabled !== false &&
    compliance?.prudentCorporate?.legalName
  ) {
    principals.push({
      name: compliance.prudentCorporate.legalName,
      reg: compliance.prudentCorporate.sebiRegistrationNumber,
    })
  }
  if (principals.length === 0) return ''
  const names = principals.map((p) => p.name).join(' / ')
  const regs = principals
    .map((p) => p.reg)
    .filter(Boolean)
    .join(', ')
  return regs
    ? `Introduced by Satyakii Finadvisors LLP, associated with the principal broker(s) ${names}. Principal broker SEBI Reg. ${regs}. Transactions are executed by the principal broker.`
    : `Introduced by Satyakii Finadvisors LLP, associated with the principal broker(s) ${names}. Transactions are executed by the principal broker.`
}

const MiniStat = ({
  label,
  value,
  subtitle,
}: {
  label: string
  value: React.ReactNode
  subtitle?: React.ReactNode
}) => (
  <div className="min-w-0">
    <div className="text-[0.65rem] uppercase tracking-wider text-muted">
      {label}
    </div>
    <div className="mt-0.5 text-sm font-semibold leading-tight tabular-nums text-foreground">
      {value}
    </div>
    {subtitle ? (
      <div className="mt-0.5 text-[0.65rem] leading-tight text-muted">{subtitle}</div>
    ) : null}
  </div>
)

export function BondCard({
  bond,
  compliance,
  variant = 'listing',
  className,
}: Props) {
  const issuer = resolveIssuer(bond.issuer, bond.issuerNameCached)
  const compliancyLine = principalLine(compliance)
  const payout = payoutLabel(bond.payoutFrequency, bond.payoutStructure)
  const coupon = couponDisplay(bond.couponRate, bond.payoutStructure)
  const paysAtMaturity =
    bond.payoutStructure === 'zero_coupon' ||
    bond.payoutStructure === 'cumulative'
  const compounding =
    bond.payoutStructure === 'cumulative'
      ? compoundingLabel(bond.compoundingFrequency)
      : null
  const minRupees = bond.minOrderValue
    ? bond.minOrderValue
    : (bond.pricePerBond ?? 0) * (bond.minOrderQty ?? 1)
  const isHero = variant === 'detail-hero'
  const detailHref = bond.slug ? `/bonds/${bond.slug}` : undefined

  const headlineSizeClass = isHero ? 'text-2xl' : 'text-base'
  const cardCls = cn(
    'rounded-[var(--radius)] border border-border bg-background',
    isHero ? 'p-6 sm:p-8 shadow-sm' : 'p-5',
    className,
  )

  const headlineCls = cn(
    'mt-0.5 block font-semibold leading-snug text-foreground',
    headlineSizeClass,
    detailHref ? 'hover:text-primary' : '',
  )

  return (
    <article className={cardCls} data-variant={variant}>
      {/* Header */}
      <div className="flex items-start gap-3">
        {issuer.logoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={issuer.logoUrl}
            alt={issuer.name}
            className="h-10 w-10 flex-shrink-0 rounded border border-border object-contain"
          />
        ) : (
          <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded bg-primary/10 text-xs font-semibold text-primary">
            {issuer.name.slice(0, 2).toUpperCase() || 'BD'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted">
            {bond.cardSubtitleOverride || issuer.name}
          </div>
          {detailHref ? (
            <Link href={detailHref} className={headlineCls}>
              {bond.displayName ?? '—'}
            </Link>
          ) : (
            <div className={headlineCls}>{bond.displayName ?? '—'}</div>
          )}
          {bond.isin ? (
            <div className="mt-1 font-mono text-[0.7rem] text-muted">
              ISIN {bond.isin}
            </div>
          ) : null}
        </div>
      </div>

      {/* Badges row below title — keeps headline full-width */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <ListingBadge listing={bond.listing} />
        <RatingBadge
          rating={bond.creditRating}
          agency={bond.ratingAgency}
          outlook={
            bond.ratingOutlook as
              | 'stable'
              | 'positive'
              | 'negative'
              | 'rating_watch'
              | undefined
          }
        />
        <FeaturedBadgeStrip badges={bond.badges as never} />
        <TagPills tags={bond.tags as never} />
      </div>

      {bond.shortPitch ? (
        <p className="mt-3 line-clamp-2 text-sm text-muted">{bond.shortPitch}</p>
      ) : null}

      {/* Mini-stat strip — 2 cols on narrow phones, 3 cols from sm up.
          Avoids cramming 5 cells into the narrow card widths the listing
          page uses, which previously caused truncation on Maturity / Payout. */}
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-[var(--radius)] border border-border bg-foreground/[0.02] p-3 sm:grid-cols-3">
        <MiniStat label="Coupon" value={coupon.value} subtitle={coupon.subtitle} />
        <MiniStat label="Payout" value={payout.label} />
        {/* Cumulative bonds: how interest compounds internally (informational).
            Only shown when a real frequency is set. */}
        {compounding ? (
          <MiniStat label="Compounding" value={compounding} />
        ) : null}
        <MiniStat
          label="Maturity"
          value={formatMonthYear(bond.maturityDate)}
          subtitle={
            bond.tenureRemainingDays
              ? `${formatTenure(bond.tenureRemainingDays)} left`
              : undefined
          }
        />
        <MiniStat
          label="Face"
          value={`₹${formatINR(bond.faceValue)}`}
        />
        {/* Zero-coupon / cumulative bonds redeem at a stated maturity value
            (typically above face) — that's the whole point of the structure,
            so surface it. Hidden for periodic bonds where it doesn't apply. */}
        {paysAtMaturity && bond.maturityValue != null ? (
          <MiniStat
            label="Maturity Value"
            value={`₹${formatINR(bond.maturityValue)}`}
          />
        ) : null}
        <MiniStat
          label="Min Qty"
          value={`${bond.minOrderQty ?? 1}`}
          subtitle={`₹${formatINR(minRupees)}`}
        />
      </div>

      {/* Price + YTM — each routes through IndicativeValue so a tiny
          marker still appears next to the number per HR3. */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-[var(--radius)] border border-border p-3">
          <div className="text-[0.6rem] uppercase tracking-wider text-muted">
            Price
          </div>
          <div className="mt-1">
            <IndicativeValue
              value={formatINR(bond.pricePerBond)}
              prefix="₹"
              size={isHero ? 'xl' : 'md'}
              marker="pill"
            />
          </div>
        </div>
        <div className="rounded-[var(--radius)] border border-primary/40 bg-primary/[0.04] p-3">
          <div className="text-[0.6rem] uppercase tracking-wider text-primary">
            YTM
          </div>
          <div className="mt-1">
            <IndicativeValue
              value={bond.ytmComputed != null ? formatPct(bond.ytmComputed, 2) : '—'}
              suffix="%"
              size={isHero ? 'xl' : 'md'}
              marker="pill"
            />
          </div>
          {bond.currentYieldComputed != null ? (
            <div className="mt-1.5 text-[0.65rem] text-muted">
              CY {formatPct(bond.currentYieldComputed, 2)}%
            </div>
          ) : null}
        </div>
      </div>

      {/* Accrued + security row */}
      <div className="mt-3 flex items-start justify-between gap-3 text-xs">
        <div className="min-w-0">
          <div className="uppercase tracking-wider text-muted">Accrued</div>
          <div className="mt-0.5">
            <IndicativeValue
              value={
                bond.accruedInterestComputed != null
                  ? formatINR(bond.accruedInterestComputed, { digits: 2 })
                  : '—'
              }
              prefix="₹"
              size="sm"
              marker="inline"
            />
          </div>
        </div>
        <div className="min-w-0 text-right">
          <div className="uppercase tracking-wider text-muted">Security</div>
          <div className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-foreground">
            <Shield className="h-3.5 w-3.5 text-muted" />
            <span className="truncate">
              {securityLabel(bond.securityType, bond.assetCoverRatio)}
            </span>
          </div>
        </div>
      </div>

      {/* Settlement / Demat info */}
      <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3 text-[0.7rem] text-muted">
        <span className="inline-flex items-center gap-1">
          <Wallet className="h-3 w-3" />
          Demat required
        </span>
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          T+2 settlement
        </span>
        <span className="inline-flex items-center gap-1">
          <Coins className="h-3 w-3" />
          Offline transaction
        </span>
      </div>

      {/* CTAs — suppressed on detail-hero, where the page renders its own action row. */}
      {isHero ? null : (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <EnquireButton
            productSlug={bond.slug}
            productType="bond"
            className="flex-1 sm:flex-initial"
          />
          <AddToCompareButton isin={bond.isin} />
        </div>
      )}

      {/* Compliance line */}
      {compliancyLine ? (
        <p className="mt-3 text-[0.65rem] leading-relaxed text-muted">
          {compliancyLine}
        </p>
      ) : null}
    </article>
  )
}
