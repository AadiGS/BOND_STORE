/**
 * /about — custom-coded marketing page (server component).
 *
 * Rendered directly by app/(frontend)/about/page.tsx. Does NOT pull content
 * from the Pages collection. The Pages record with slug 'about' is preserved
 * for reference but no longer drives the route.
 *
 * Saaransh cannot edit this page from the admin panel. To change copy,
 * the developer (Aadi) edits this file. See docs/admin-guide.md.
 *
 * Section order (per spec):
 *   1. Hero (50/50 portrait left, headline right)
 *   2. Headline numbers (3 hero stats, narrow centered, tinted bg)
 *   3. The founding rationale (narrow first-person prose)
 *   4. Background / credentials (2-col card)
 *   5. How we work (3 principle columns)
 *   6. Pull quote (centered)
 *   7. What we don't do (numbered list)
 *   8. Regulatory standing + reg-ID box (data from Compliance global)
 *   9. Personal close + CTA (accent background, Brand global)
 *
 * HR compliance:
 *   - HR1: no "guaranteed" / "100% safe" / "risk-free"
 *   - HR2: every CTA is "Talk to Saaransh →" / "Write to Saaransh →" routed
 *          to /enquire?type=general
 *   - HR4: all registration numbers read from the Compliance global
 */

import { ArrowRight, Compass, ShieldCheck, Users } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { Eyebrow, MarketingSection, SectionHeading } from './_primitives'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/* ───────────────────────── Types from Payload globals ───────────────────────── */

export type AboutBrand = {
  siteName?: string
  contactEmail?: string
  contactPhone?: string
  whatsappNumber?: string
}

export type AboutCompliance = {
  llpRegistrationNumber?: string
  amfiArn?: string
  irdaiRegistrationNumber?: string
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
}

type AboutPageProps = {
  brand: AboutBrand
  compliance: AboutCompliance
}

/* ───────────────────────── Static content ───────────────────────── */

const PAST_FIRMS = [
  'HSBC',
  'JM Financial',
  'ING Vysya Bank',
  'Motilal Oswal',
] as const

const PRINCIPLES = [
  {
    icon: ShieldCheck,
    title: 'Only secured paper',
    body:
      'Government bonds and secured corporate bonds. No unsecured exposure dressed up as safe. No exotic structures we wouldn’t recommend to our own family.',
  },
  {
    icon: Compass,
    title: 'Client-led, not product-led',
    body:
      'We start with what you’re trying to achieve. Regular income, capital preservation, tax efficiency, succession planning. Then we find the options that fit. Not the other way around.',
  },
  {
    icon: Users,
    title: 'Family-first relationships',
    body:
      'Several families we work with started 12 years ago. Now we advise the next generation too. We’re not optimising for a single transaction. We’re here for the long arc.',
  },
] as const

const WONT_DO = [
  'Unsecured corporate bonds, regardless of yield.',
  'Penny stocks, exotic derivatives, or anything that requires explaining the risk in more than three sentences.',
  'Insurance products structured primarily as investments (ULIPs, traditional endowment).',
  'Anything we wouldn’t put our own family’s money in.',
] as const

const HEADLINE_STATS = [
  { value: '14', label: 'Years independent practice' },
  { value: '75', label: 'Families advised' },
  { value: '₹150 Cr+', label: 'Cumulative transactions' },
] as const

/* ───────────────────────── Local sub-components ───────────────────────── */

function StatTile({
  value,
  label,
}: {
  value: string
  label: string
}) {
  return (
    <div className="text-center">
      <p className="font-fraunces text-6xl font-semibold leading-none tracking-tight text-foreground sm:text-7xl lg:text-[7rem]">
        {value}
      </p>
      <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-muted">
        {label}
      </p>
    </div>
  )
}

function CredentialItem({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
        {label}
      </p>
      <p className="text-base leading-relaxed text-foreground">{children}</p>
    </div>
  )
}

function RegIdRow({
  label,
  value,
}: {
  label: string
  value: string | undefined
}) {
  if (!value) return null
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/60 py-2.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium uppercase tracking-wider text-muted">
        {label}
      </span>
      <span className="font-mono text-sm text-foreground">{value}</span>
    </div>
  )
}

function NumberedDont({
  index,
  children,
}: {
  index: number
  children: ReactNode
}) {
  return (
    <li className="flex gap-5 border-b border-border/60 py-5 last:border-b-0">
      <span className="font-fraunces text-3xl font-semibold leading-none text-primary/40">
        {String(index).padStart(2, '0')}
      </span>
      <p className="pt-1 text-base leading-relaxed text-foreground sm:text-lg">
        {children}
      </p>
    </li>
  )
}

/* ───────────────────────── Main component ───────────────────────── */

export function AboutPage({ brand, compliance }: AboutPageProps) {
  const waDigits = (brand.whatsappNumber ?? '').replace(/[^\d]/g, '')
  const waHref = waDigits ? `https://wa.me/${waDigits}` : undefined
  const telHref = brand.contactPhone
    ? `tel:${brand.contactPhone.replace(/[^+\d]/g, '')}`
    : undefined

  const smcReg = compliance.smcGlobal?.sebiRegistrationNumber
  const prudentReg = compliance.prudentCorporate?.sebiRegistrationNumber

  return (
    <>
      {/* ────────────────── 1. Hero ────────────────── */}
      <MarketingSection
        pad="xl"
        className="bg-gradient-to-br from-primary/[0.04] via-background to-background"
      >
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
          <div className="order-1 mx-auto w-full max-w-md lg:order-none lg:max-w-none">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgba(14,42,92,0.35)] ring-1 ring-foreground/5">
              <Image
                src="/about/saaransh.jpeg"
                alt="Saaransh Sonie, Founder of Satyakii Finadvisors LLP"
                fill
                priority
                quality={90}
                sizes="(min-width: 1024px) 42vw, (min-width: 640px) 70vw, 90vw"
                className="object-cover object-top"
              />
              {/* subtle dark vignette for portrait depth */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-foreground/[0.06] via-transparent to-transparent"
              />
            </div>
          </div>

          <div className="order-2 lg:order-none">
            <Eyebrow>About Satyakii</Eyebrow>
            <h1 className="mt-4 font-fraunces text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-[3.6rem] xl:text-[4.2rem]">
              Twenty-two years in fixed income.
              <span className="block text-foreground/70">
                Built family by family.
              </span>
            </h1>
            <p className="mt-6 max-w-[36rem] text-lg leading-[1.7] text-muted sm:text-xl">
              Saaransh Sonie has been advising families on bonds, mutual funds,
              and structured fixed-income products since 2002. Satyakii
              Finadvisors LLP, formed in October 2024, is the practice he built
              into its own firm.
            </p>
            <div className="mt-8 h-px w-24 bg-foreground/15" />
            <div className="mt-8">
              <Button
                href="/enquire?type=general"
                size="lg"
                className="gap-2"
              >
                Talk to Saaransh <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </MarketingSection>

      {/* ────────────────── 2. Headline numbers ────────────────── */}
      <MarketingSection tone="tint" pad="lg">
        <div className="mx-auto max-w-[44rem]">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-6">
            {HEADLINE_STATS.map((s) => (
              <StatTile key={s.label} value={s.value} label={s.label} />
            ))}
          </div>
          <p className="mt-10 text-center text-xs italic leading-relaxed text-muted sm:text-sm">
            Numbers reflect 14 years of advisory work, including the period
            preceding Satyakii Finadvisors LLP&rsquo;s formation in October
            2024.
          </p>
        </div>
      </MarketingSection>

      {/* ────────────────── 3. Founding rationale ────────────────── */}
      <MarketingSection pad="lg">
        <div className="mx-auto max-w-[44rem] text-center">
          <Eyebrow>Why Satyakii</Eyebrow>
          <SectionHeading align="center" className="mt-4">
            After fourteen years in banks and brokerages, the practice deserved
            its own firm.
          </SectionHeading>
        </div>
        <div className="mx-auto mt-12 max-w-[44rem] space-y-6 text-left">
          <p className="text-lg leading-[1.85] text-foreground/85 sm:text-xl">
            I started in fixed-income advisory in 2002. The 22 years since have
            been spent inside HSBC, JM Financial, ING Vysya Bank, and Motilal
            Oswal &mdash; and for the last 14, building my own advisory
            practice alongside that experience.
          </p>
          <p className="text-lg leading-[1.85] text-foreground/85 sm:text-xl">
            In October 2024, I formed Satyakii Finadvisors LLP to give that
            practice its own structure. The work didn&rsquo;t change. What
            changed is that families I&rsquo;ve worked with for a decade now
            have a single firm to deal with, with clear processes, clear
            documentation, and a single point of contact. Me.
          </p>
          <p className="text-lg leading-[1.85] text-foreground/85 sm:text-xl">
            Bonds are the core of what I do. Government bonds and secured
            corporate bonds, specifically. I don&rsquo;t recommend instruments
            I wouldn&rsquo;t put my own family&rsquo;s money in.
          </p>
        </div>
      </MarketingSection>

      {/* ────────────────── 4. Credentials block ────────────────── */}
      <MarketingSection tone="tint" pad="lg">
        <SectionHeading align="center">Background</SectionHeading>
        <div className="mx-auto mt-12 max-w-[60rem] rounded-3xl border border-border bg-background p-6 sm:p-10 lg:p-14">
          <div className="grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2 md:gap-y-10">
            <CredentialItem label="Experience">
              22 years total, 14 years independent.
            </CredentialItem>
            <CredentialItem label="Education">
              MMS, Finance with Marketing.
            </CredentialItem>

            <CredentialItem label="Past firms">
              <span className="flex flex-wrap gap-x-2 gap-y-1">
                {PAST_FIRMS.map((firm, i) => (
                  <span key={firm} className="inline-flex items-center gap-2">
                    {firm}
                    {i < PAST_FIRMS.length - 1 ? (
                      <span aria-hidden className="text-muted">
                        &middot;
                      </span>
                    ) : null}
                  </span>
                ))}
              </span>
            </CredentialItem>
            <CredentialItem label="Certification">
              NISM Mutual Fund Advisor (Series V-A).
            </CredentialItem>

            <CredentialItem label="Specialisation">
              Fixed income, mutual funds, and structured products for HNIs and
              families.
            </CredentialItem>
            <CredentialItem label="Regulatory standing">
              Authorised Person of SMC Global Securities and Prudent Corporate
              Advisory Services. SEBI registered through principal brokers.
            </CredentialItem>
          </div>
        </div>
      </MarketingSection>

      {/* ────────────────── 5. How we work ────────────────── */}
      <MarketingSection pad="lg">
        <SectionHeading align="center">How we work</SectionHeading>
        <div className="mx-auto mt-14 grid max-w-[68rem] grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {PRINCIPLES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-7 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/[0.08] text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {title}
              </h3>
              <p className="text-base leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </MarketingSection>

      {/* ────────────────── 6. Pull quote ────────────────── */}
      <MarketingSection pad="md">
        <div className="mx-auto max-w-[48rem] text-center">
          <p className="font-fraunces text-3xl font-medium leading-[1.25] tracking-tight text-foreground sm:text-4xl lg:text-[2.5rem]">
            &ldquo;In 22 years, I&rsquo;ve seen what works and what
            doesn&rsquo;t. The boring answers usually win.&rdquo;
          </p>
          <p className="mt-6 text-xs font-medium uppercase tracking-[0.18em] text-muted">
            Saaransh Sonie, Founder
          </p>
        </div>
      </MarketingSection>

      {/* ────────────────── 7. What we don't do ────────────────── */}
      <MarketingSection tone="tint" pad="lg">
        <div className="mx-auto max-w-[50rem]">
          <SectionHeading align="center">What we don&rsquo;t do</SectionHeading>
          <p className="mx-auto mt-4 max-w-[40rem] text-center text-base leading-relaxed text-muted sm:text-lg">
            Saying no is part of advisory. Here&rsquo;s what we step away from.
          </p>
          <ol className="mt-10 list-none divide-y divide-border/0 rounded-2xl border border-border bg-background px-6 sm:px-10">
            {WONT_DO.map((text, i) => (
              <NumberedDont key={text} index={i + 1}>
                {text}
              </NumberedDont>
            ))}
          </ol>
        </div>
      </MarketingSection>

      {/* ────────────────── 8. Regulatory transparency ────────────────── */}
      <MarketingSection pad="lg">
        <div className="mx-auto max-w-[52rem]">
          <SectionHeading align="center">
            Regulatory standing and transparency
          </SectionHeading>
          <p className="mt-6 text-base leading-[1.85] text-foreground/80 sm:text-lg">
            Satyakii Finadvisors LLP is constituted as an LLP under Indian law.
            The practice operates as an Authorised Person of SMC Global
            Securities Ltd and Prudent Corporate Advisory Services Ltd, both
            SEBI registered. We are not a registered Investment Adviser under
            SEBI; our role is advisory and product distribution within the AP
            framework. All compensation comes from the principal brokers based
            on transactions you choose to make. We disclose compensation in
            writing on request.
          </p>

          <div
            className={cn(
              'mt-10 rounded-2xl border border-border bg-foreground/[0.02] p-6 sm:p-8',
            )}
            aria-label="Registration numbers"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              Registration identifiers
            </p>
            <div className="mt-4">
              <RegIdRow
                label="LLPIN"
                value={compliance.llpRegistrationNumber}
              />
              <RegIdRow
                label={`SEBI — ${
                  compliance.smcGlobal?.legalName ?? 'SMC Global'
                }`}
                value={smcReg}
              />
              <RegIdRow
                label={`SEBI — ${
                  compliance.prudentCorporate?.legalName ?? 'Prudent Corporate'
                }`}
                value={prudentReg}
              />
              <RegIdRow label="AMFI ARN" value={compliance.amfiArn} />
              <RegIdRow
                label="IRDAI"
                value={compliance.irdaiRegistrationNumber}
              />
            </div>
            {!compliance.llpRegistrationNumber &&
            !smcReg &&
            !prudentReg &&
            !compliance.amfiArn ? (
              <p className="text-sm italic text-muted">
                Registration numbers are configured in{' '}
                <span className="font-medium">Admin &rarr; Compliance</span>{' '}
                and will appear here once filled in.
              </p>
            ) : null}
          </div>
        </div>
      </MarketingSection>

      {/* ────────────────── 9. Personal close + CTA ────────────────── */}
      <MarketingSection tone="accent" pad="xl">
        <div className="mx-auto max-w-[44rem] text-center text-white">
          <SectionHeading inverted align="center">
            Want to talk?
          </SectionHeading>
          <p className="mx-auto mt-6 max-w-[36rem] text-lg leading-[1.85] text-white/85 sm:text-xl">
            If you&rsquo;re considering bonds for your portfolio, want a second
            opinion on what your bank is recommending, or are thinking through
            where to deploy retirement corpus or family capital, write to me. I
            respond to every enquiry myself. The initial conversation is free,
            and there&rsquo;s no obligation.
          </p>
          <p className="mt-6 font-fraunces text-lg italic text-white/90">
            &mdash; Saaransh
          </p>
          <div className="mt-10 flex justify-center">
            <Button
              href="/enquire?type=general"
              variant="inverted"
              size="lg"
              className="gap-2"
            >
              Write to Saaransh <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          {brand.contactPhone || waHref ? (
            <p className="mt-6 text-sm text-white/80">
              Or call us at{' '}
              {telHref ? (
                <Link
                  href={telHref}
                  className="font-medium text-white underline-offset-4 hover:underline"
                >
                  {brand.contactPhone}
                </Link>
              ) : (
                <span className="font-medium text-white">
                  {brand.contactPhone}
                </span>
              )}
              .{' '}
              {waHref ? (
                <>
                  WhatsApp also works:{' '}
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-white underline-offset-4 hover:underline"
                  >
                    {brand.whatsappNumber}
                  </a>
                  .
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      </MarketingSection>
    </>
  )
}

