type Compliance = Record<string, unknown> & {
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
  grievanceOfficer?: {
    name?: string
    designation?: string
    email?: string
    phone?: string
    responseTimelineDays?: number
  }
  escalationPath?: string
}

const Field = ({
  label,
  value,
}: {
  label: string
  value?: string | number | null
}) => {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className="text-xs">
      <span className="font-medium text-foreground">{label}:</span>{' '}
      <span className="text-muted">{value}</span>
    </div>
  )
}

type Props = {
  compliance: Compliance | null | undefined
  variant?: 'footer' | 'legal'
}

export function CompliancePostscript({ compliance, variant = 'footer' }: Props) {
  if (!compliance) return null
  const c = compliance
  const principals: Array<{ name: string; reg: string }> = []
  if (c.smcGlobal?.enabled !== false && c.smcGlobal?.legalName) {
    principals.push({
      name: c.smcGlobal.legalName,
      reg: c.smcGlobal.sebiRegistrationNumber ?? '',
    })
  }
  if (
    c.prudentCorporate?.enabled !== false &&
    c.prudentCorporate?.legalName
  ) {
    principals.push({
      name: c.prudentCorporate.legalName,
      reg: c.prudentCorporate.sebiRegistrationNumber ?? '',
    })
  }

  const apRows = (c.apCodes ?? []).filter(
    (r) => r.principal && r.exchange && r.code,
  )

  const headingClass =
    variant === 'legal'
      ? 'text-sm font-semibold uppercase tracking-wide text-foreground'
      : 'text-xs font-semibold uppercase tracking-wide text-muted'

  return (
    <div className="space-y-6 border-t border-border pt-6">
      {principals.length > 0 ? (
        <div>
          <h4 className={headingClass}>Authorised Partner of</h4>
          <ul className="mt-2 space-y-1">
            {principals.map((p) => (
              <li key={p.name} className="text-xs">
                <span className="font-medium text-foreground">{p.name}</span>
                {p.reg ? (
                  <>
                    {' '}
                    <span className="text-muted">— SEBI Reg.</span>{' '}
                    <span className="text-muted">{p.reg}</span>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {apRows.length > 0 ? (
        <div>
          <h4 className={headingClass}>AP Codes</h4>
          <table className="mt-2 w-full text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 text-left font-medium">Principal</th>
                <th className="py-1 text-left font-medium">Exchange</th>
                <th className="py-1 text-left font-medium">Code</th>
              </tr>
            </thead>
            <tbody>
              {apRows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="py-1">{r.principal}</td>
                  <td className="py-1">{r.exchange}</td>
                  <td className="py-1">{r.code}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div>
        <h4 className={headingClass}>Registrations</h4>
        <div className="mt-2 space-y-1">
          <Field label="LLPIN" value={c.llpRegistrationNumber} />
          <Field label="GSTIN" value={c.gstin} />
          <Field label="PAN" value={c.panNumber} />
          <Field label="AMFI ARN" value={c.amfiArn} />
          <Field label="IRDAI Reg." value={c.irdaiRegistrationNumber} />
        </div>
      </div>

      {c.grievanceOfficer?.name ? (
        <div>
          <h4 className={headingClass}>Grievance Officer</h4>
          <div className="mt-2 space-y-1">
            <Field label="Name" value={c.grievanceOfficer.name} />
            <Field label="Designation" value={c.grievanceOfficer.designation} />
            <Field label="Email" value={c.grievanceOfficer.email} />
            <Field label="Phone" value={c.grievanceOfficer.phone} />
            <Field
              label="Response timeline"
              value={
                c.grievanceOfficer.responseTimelineDays
                  ? `${c.grievanceOfficer.responseTimelineDays} days`
                  : null
              }
            />
          </div>
        </div>
      ) : null}

      {c.escalationPath && variant === 'legal' ? (
        <div>
          <h4 className={headingClass}>Escalation</h4>
          <p className="mt-2 whitespace-pre-line text-xs text-muted">
            {c.escalationPath}
          </p>
        </div>
      ) : null}
    </div>
  )
}
