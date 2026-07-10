import Link from 'next/link'

type Principal = {
  enabled?: boolean
  legalName?: string
  sebiRegistrationNumber?: string
  relationship?: string
}

type Compliance = Record<string, unknown> & {
  smcGlobal?: Principal
  prudentCorporate?: Principal
  kediaCapital?: Principal
  apCodes?: Array<{
    principal?: string
    exchange?: string
    code?: string
  }>
  llpRegistrationNumber?: string
  amfiArn?: string
  irdaiRegistrationNumber?: string
  gstin?: string
  panNumber?: string
  registeredAddress?: string
  grievanceOfficer?: {
    name?: string
    designation?: string
    email?: string
    phone?: string
    responseTimelineDays?: number
    acknowledgementTimelineDays?: number
    workingHours?: string
  }
  escalationPath?: string
}

const Field = ({
  label,
  value,
  href,
}: {
  label: string
  value?: string | number | null
  href?: string
}) => {
  if (value === null || value === undefined || value === '') return null
  const display = String(value)
  return (
    <div className="text-xs leading-relaxed">
      <span className="font-medium text-foreground">{label}:</span>{' '}
      {href ? (
        <a
          href={href}
          className="text-muted underline-offset-2 hover:text-primary hover:underline"
        >
          {display}
        </a>
      ) : (
        <span className="text-muted">{display}</span>
      )}
    </div>
  )
}

type PrincipalRow = { name: string; reg: string; relationship: string }

const PrincipalList = ({
  heading,
  items,
  headingClass,
}: {
  heading: string
  items: PrincipalRow[]
  headingClass: string
}) =>
  items.length > 0 ? (
    <div className="space-y-2">
      <h4 className={headingClass}>{heading}</h4>
      <ul className="space-y-1.5">
        {items.map((p) => (
          <li key={p.name} className="text-xs leading-relaxed">
            <div className="font-medium text-foreground">{p.name}</div>
            {p.reg ? (
              <div className="text-muted">SEBI Reg. {p.reg}</div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  ) : null

type Props = {
  compliance: Compliance | null | undefined
  variant?: 'footer' | 'legal'
}

export function CompliancePostscript({ compliance, variant = 'footer' }: Props) {
  if (!compliance) return null
  const c = compliance

  const toPrincipal = (g?: Principal): PrincipalRow | null =>
    g && g.enabled !== false && g.legalName
      ? {
          name: g.legalName,
          reg: g.sebiRegistrationNumber ?? '',
          relationship: g.relationship ?? 'referral',
        }
      : null
  const allPrincipals = [c.smcGlobal, c.prudentCorporate, c.kediaCapital]
    .map(toPrincipal)
    .filter((p): p is PrincipalRow => Boolean(p))
  const subBrokers = allPrincipals.filter((p) => p.relationship === 'sub_broker')
  const referrals = allPrincipals.filter((p) => p.relationship !== 'sub_broker')

  const apRows = (c.apCodes ?? []).filter(
    (r) => r.principal && r.exchange && r.code,
  )

  // Suppress the Registrations heading if every numeric / id field is empty —
  // a lone label with no values reads as broken on the public site.
  const hasAnyReg =
    Boolean(c.llpRegistrationNumber) ||
    Boolean(c.gstin) ||
    Boolean(c.panNumber) ||
    Boolean(c.amfiArn) ||
    Boolean(c.irdaiRegistrationNumber) ||
    Boolean(c.registeredAddress)

  const grievance = c.grievanceOfficer
  const hasGrievance = Boolean(grievance?.name)

  const headingClass =
    variant === 'legal'
      ? 'text-sm font-semibold uppercase tracking-wide text-foreground'
      : 'text-[0.7rem] font-semibold uppercase tracking-wider text-muted'

  return (
    <div className="border-t border-border pt-8">
      {/* Multi-column grid so wide footers don't stack as a single tall ribbon.
       * Each section is pinned to a specific column so the Grievance block
       * always sits at the far right even when the middle Registrations
       * column is empty. */}
      <div className="grid grid-cols-1 gap-x-8 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
        {allPrincipals.length > 0 ? (
          <div className="space-y-6 lg:col-start-1">
            <PrincipalList
              heading="Registered sub-broker of"
              items={subBrokers}
              headingClass={headingClass}
            />
            <PrincipalList
              heading="Referral partner for"
              items={referrals}
              headingClass={headingClass}
            />
          </div>
        ) : null}

        {hasAnyReg ? (
          <div className="space-y-2 lg:col-start-2">
            <h4 className={headingClass}>Registrations</h4>
            <div className="space-y-1">
              <Field label="LLPIN" value={c.llpRegistrationNumber} />
              <Field label="GSTIN" value={c.gstin} />
              <Field label="PAN" value={c.panNumber} />
              <Field label="AMFI ARN" value={c.amfiArn} />
              <Field label="IRDAI Reg." value={c.irdaiRegistrationNumber} />
              {c.registeredAddress ? (
                <div className="text-xs leading-relaxed">
                  <span className="font-medium text-foreground">
                    Registered office:
                  </span>{' '}
                  <span className="whitespace-pre-line text-muted">
                    {c.registeredAddress}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Public footer never inlines the grievance officer's personal
         * contact details — that lives on the dedicated Grievance Redressal
         * page (and on the Privacy Policy). Footer only flags where to find it. */}
        {hasGrievance && variant === 'footer' ? (
          <div className="space-y-2 lg:col-start-3">
            <h4 className={headingClass}>Grievances</h4>
            <p className="text-xs leading-relaxed text-muted">
              For complaints or data-privacy concerns, please see our{' '}
              <Link
                href="/grievance-redressal"
                className="font-medium text-foreground underline-offset-2 hover:text-primary hover:underline"
              >
                Grievance Redressal
              </Link>{' '}
              page for the designated officer&apos;s contact details and
              response timelines.
            </p>
          </div>
        ) : null}

        {hasGrievance && variant === 'legal' ? (
          <div className="space-y-2 lg:col-start-3">
            <h4 className={headingClass}>Grievance Officer</h4>
            <div className="space-y-1">
              <Field label="Name" value={grievance?.name} />
              <Field label="Designation" value={grievance?.designation} />
              <Field
                label="Email"
                value={grievance?.email}
                href={grievance?.email ? `mailto:${grievance.email}` : undefined}
              />
              <Field
                label="Phone"
                value={grievance?.phone}
                href={grievance?.phone ? `tel:${grievance.phone}` : undefined}
              />
              {grievance?.acknowledgementTimelineDays ? (
                <Field
                  label="Acknowledge within"
                  value={`${grievance.acknowledgementTimelineDays} working day${
                    grievance.acknowledgementTimelineDays === 1 ? '' : 's'
                  }`}
                />
              ) : null}
              {grievance?.responseTimelineDays ? (
                <Field
                  label="Resolve within"
                  value={`${grievance.responseTimelineDays} working day${
                    grievance.responseTimelineDays === 1 ? '' : 's'
                  }`}
                />
              ) : null}
              {grievance?.workingHours ? (
                <Field label="Working hours" value={grievance.workingHours} />
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* AP Codes table — full width when present, since it's tabular. */}
      {apRows.length > 0 ? (
        <div className="mt-8 space-y-2">
          <h4 className={headingClass}>AP Codes</h4>
          <div className="overflow-x-auto">
            <table className="w-full max-w-xl text-xs">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-1.5 pr-4 text-left font-medium">
                    Principal
                  </th>
                  <th className="py-1.5 pr-4 text-left font-medium">
                    Exchange
                  </th>
                  <th className="py-1.5 text-left font-medium">Code</th>
                </tr>
              </thead>
              <tbody>
                {apRows.map((r, i) => (
                  <tr key={i} className="border-b border-border/60 last:border-b-0">
                    <td className="py-1.5 pr-4 text-foreground">
                      {r.principal}
                    </td>
                    <td className="py-1.5 pr-4 text-muted">{r.exchange}</td>
                    <td className="py-1.5 font-mono text-foreground">
                      {r.code}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {c.escalationPath && variant === 'legal' ? (
        <div className="mt-8 space-y-2">
          <h4 className={headingClass}>Escalation</h4>
          <p className="whitespace-pre-line text-xs leading-relaxed text-muted">
            {c.escalationPath}
          </p>
        </div>
      ) : null}
    </div>
  )
}
