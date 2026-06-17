import type { Metadata } from 'next'
import Link from 'next/link'
import { Plus } from 'lucide-react'

import { EnquireButton } from '@/components/product/EnquireButton'
import { IndicativeValue } from '@/components/product/IndicativeValue'
import { ListingBadge } from '@/components/product/ListingBadge'
import { RatingBadge } from '@/components/product/RatingBadge'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Button } from '@/components/ui/button'
import { getBondByISIN } from '@/lib/bonds-query'
import {
  formatINR,
  formatMonthYear,
  formatPct,
  formatTenure,
  payoutLabel,
  securityLabel,
} from '@/lib/format'

export const metadata: Metadata = {
  title: 'Compare Bonds | Satyakii Finadvisors',
  description: 'Compare up to 3 listed bonds side by side. Yields and prices are indicative.',
}

const MAX = 3

type Bond = Record<string, unknown> & {
  id?: string | number
  isin?: string
  slug?: string
  displayName?: string
  issuerNameCached?: string
  listing?: string
  securityType?: string
  assetCoverRatio?: number
  payoutFrequency?: string
  couponRate?: number
  faceValue?: number
  minOrderValue?: number
  minOrderQty?: number
  pricePerBond?: number
  ytmComputed?: number | null
  accruedInterestComputed?: number | null
  maturityDate?: string | Date
  tenureRemainingDays?: number
  creditRating?: string
  ratingAgency?: string
  ratingOutlook?: 'stable' | 'positive' | 'negative' | 'rating_watch'
}

const Row = ({
  label,
  values,
  width,
}: {
  label: string
  values: React.ReactNode[]
  width: number
}) => (
  <tr className="border-b border-border align-top">
    <th
      scope="row"
      className="w-44 py-3 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-muted"
    >
      {label}
    </th>
    {Array.from({ length: width }).map((_, i) => (
      <td key={i} className="py-3 pr-4 text-sm">
        {values[i] ?? '—'}
      </td>
    ))}
  </tr>
)

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function ComparePage({ searchParams }: Props) {
  const sp = await searchParams
  const raw = typeof sp.bonds === 'string' ? sp.bonds : ''
  const isins = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX)

  if (isins.length === 0) {
    return (
      <Section pad="lg">
        <Container size="medium">
          <h1 className="text-3xl font-semibold">Compare Bonds</h1>
          <p className="mt-3 text-muted">
            No bonds selected. Pick up to 3 bonds from the catalog to compare them side by side.
          </p>
          <div className="mt-6">
            <Button href="/bonds">Browse bonds</Button>
          </div>
        </Container>
      </Section>
    )
  }

  const fetched = await Promise.all(isins.map((isin) => getBondByISIN(isin)))
  const bonds = fetched.filter((b): b is Bond => Boolean(b))

  if (bonds.length === 0) {
    return (
      <Section pad="lg">
        <Container size="medium">
          <h1 className="text-3xl font-semibold">Compare Bonds</h1>
          <p className="mt-3 text-muted">
            None of the selected ISINs matched a published bond. They may have been delisted or removed.
          </p>
          <div className="mt-6">
            <Button href="/bonds">Browse bonds</Button>
          </div>
        </Container>
      </Section>
    )
  }

  const width = bonds.length

  return (
    <>
      <Section pad="sm" className="border-b border-border bg-foreground/[0.02]">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> /{' '}
            <Link href="/bonds" className="hover:text-primary">Bonds</Link> /{' '}
            Compare
          </nav>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Compare Bonds</h1>
          <p className="mt-1 text-sm text-muted">
            Comparing {bonds.length} of {MAX} bond{bonds.length === 1 ? '' : 's'}. All yields and prices are indicative.
          </p>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-0">
              <thead>
                <tr>
                  <th scope="col" className="w-44" />
                  {bonds.map((b) => (
                    <th key={String(b.id)} scope="col" className="pb-4 pr-4 text-left align-top">
                      <div className="rounded-[var(--radius)] border border-border bg-background p-3">
                        <div className="text-xs text-muted">
                          {b.issuerNameCached || '—'}
                        </div>
                        <Link
                          href={b.slug ? `/bonds/${b.slug}` : '#'}
                          className="mt-1 block text-sm font-semibold leading-snug text-foreground hover:text-primary"
                        >
                          {b.displayName ?? '—'}
                        </Link>
                        <div className="mt-1 font-mono text-[0.7rem] text-muted">
                          ISIN {b.isin}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <ListingBadge listing={b.listing} />
                          <RatingBadge
                            rating={b.creditRating}
                            agency={b.ratingAgency}
                            outlook={b.ratingOutlook}
                          />
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <Row
                  label="Issuer"
                  width={width}
                  values={bonds.map((b) => b.issuerNameCached ?? '—')}
                />
                <Row
                  label="Rating"
                  width={width}
                  values={bonds.map((b) => `${(b.ratingAgency ?? '').toUpperCase()} ${b.creditRating ?? '—'}`.trim())}
                />
                <Row
                  label="YTM (indicative)"
                  width={width}
                  values={bonds.map((b) =>
                    b.ytmComputed != null ? (
                      <IndicativeValue
                        key={String(b.id)}
                        value={formatPct(b.ytmComputed)}
                        suffix="%"
                        size="sm"
                        marker="inline"
                      />
                    ) : (
                      '—'
                    ),
                  )}
                />
                <Row
                  label="Coupon (indicative)"
                  width={width}
                  values={bonds.map((b) =>
                    b.couponRate != null ? `${formatPct(b.couponRate)}%` : '—',
                  )}
                />
                <Row
                  label="Payout Frequency"
                  width={width}
                  values={bonds.map((b) => payoutLabel(b.payoutFrequency).label)}
                />
                <Row
                  label="Tenure Remaining"
                  width={width}
                  values={bonds.map((b) => formatTenure(b.tenureRemainingDays))}
                />
                <Row
                  label="Maturity"
                  width={width}
                  values={bonds.map((b) => formatMonthYear(b.maturityDate))}
                />
                <Row
                  label="Min Investment"
                  width={width}
                  values={bonds.map((b) => {
                    const v =
                      b.minOrderValue ??
                      (b.pricePerBond ?? 0) * (b.minOrderQty ?? 1)
                    return `₹${formatINR(v)}`
                  })}
                />
                <Row
                  label="Security Type"
                  width={width}
                  values={bonds.map((b) =>
                    securityLabel(b.securityType, b.assetCoverRatio),
                  )}
                />
                <Row
                  label="Listing"
                  width={width}
                  values={bonds.map((b) => (
                    <ListingBadge key={String(b.id)} listing={b.listing} />
                  ))}
                />
                <Row
                  label="Indicative Price"
                  width={width}
                  values={bonds.map((b) =>
                    b.pricePerBond != null ? (
                      <IndicativeValue
                        key={String(b.id)}
                        value={formatINR(b.pricePerBond)}
                        prefix="₹"
                        size="sm"
                        marker="inline"
                      />
                    ) : (
                      '—'
                    ),
                  )}
                />
                <Row
                  label="Accrued Interest"
                  width={width}
                  values={bonds.map((b) =>
                    b.accruedInterestComputed != null ? (
                      <IndicativeValue
                        key={String(b.id)}
                        value={formatINR(b.accruedInterestComputed, { digits: 2 })}
                        prefix="₹"
                        size="sm"
                        marker="inline"
                      />
                    ) : (
                      '—'
                    ),
                  )}
                />
                <tr>
                  <th scope="row" />
                  {bonds.map((b) => (
                    <td key={String(b.id)} className="pt-4 pr-4">
                      <EnquireButton
                        productSlug={b.slug as string | undefined}
                        productType="bond"
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {bonds.length < MAX ? (
            <div className="mt-6">
              <Button variant="outline" href="/bonds">
                <Plus className="h-4 w-4" />
                Add another bond
              </Button>
            </div>
          ) : null}

          <p className="mt-6 text-xs text-muted">
            Use the indicators on this page only as a starting point. Yields,
            prices and accrued interest are indicative, sourced as of the
            previous trading day, and subject to change. Actual transaction
            prices may differ.
          </p>
        </Container>
      </Section>
    </>
  )
}
