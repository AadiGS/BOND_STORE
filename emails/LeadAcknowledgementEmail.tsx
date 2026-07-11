import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

import { signUnsubscribeToken } from '../lib/lead-token'

type Lead = Record<string, unknown> & {
  id?: string | number
  name?: string
  email?: string
  consentMarketingGiven?: boolean
  sourceProductSnapshot?: { displayName?: string; title?: string }
  sourceProductType?: string
}

type Brand = Record<string, unknown> & {
  siteName?: string
  contactPhone?: string
  contactEmail?: string
  whatsappNumber?: string
}

type Compliance = Record<string, unknown> & {
  smcGlobal?: { enabled?: boolean; legalName?: string; sebiRegistrationNumber?: string }
  prudentCorporate?: {
    enabled?: boolean
    legalName?: string
    sebiRegistrationNumber?: string
  }
  kediaCapital?: {
    enabled?: boolean
    legalName?: string
    sebiRegistrationNumber?: string
  }
  llpRegistrationNumber?: string
  amfiArn?: string
  irdaiRegistrationNumber?: string
  grievanceOfficer?: {
    name?: string
    email?: string
    phone?: string
    responseTimelineDays?: number
  }
}

type Props = {
  lead: Lead
  brand: Brand
  compliance: Compliance
  legalBlocks: Record<string, unknown>
  siteUrl: string
  /** Already-interpolated opening line (admin-editable in EmailSettings). */
  openingLine?: string
  /** Already-interpolated subject for the email Preview. */
  subject?: string
}

export function LeadAcknowledgementEmail({
  lead,
  brand,
  compliance,
  siteUrl,
  openingLine,
  subject,
}: Props) {
  const productLabel =
    lead.sourceProductSnapshot?.displayName ||
    lead.sourceProductSnapshot?.title ||
    'your enquiry'
  const timeline = compliance.grievanceOfficer?.responseTimelineDays ?? 2
  const grievance = compliance.grievanceOfficer ?? {}
  const opening =
    openingLine ||
    `Thank you for your enquiry about ${productLabel}. Our team will contact you within ${timeline} working day${
      Number(timeline) === 1 ? '' : 's'
    }.`

  const principals: Array<{ name: string; reg?: string }> = []
  if (compliance.smcGlobal?.enabled !== false && compliance.smcGlobal?.legalName) {
    principals.push({
      name: compliance.smcGlobal.legalName,
      reg: compliance.smcGlobal.sebiRegistrationNumber,
    })
  }
  if (
    compliance.prudentCorporate?.enabled !== false &&
    compliance.prudentCorporate?.legalName
  ) {
    principals.push({
      name: compliance.prudentCorporate.legalName,
      reg: compliance.prudentCorporate.sebiRegistrationNumber,
    })
  }
  if (
    compliance.kediaCapital?.enabled !== false &&
    compliance.kediaCapital?.legalName
  ) {
    principals.push({
      name: compliance.kediaCapital.legalName,
      reg: compliance.kediaCapital.sebiRegistrationNumber,
    })
  }

  const unsubscribeUrl =
    lead.consentMarketingGiven && lead.id && lead.email
      ? `${siteUrl}/api/unsubscribe?token=${encodeURIComponent(
          signUnsubscribeToken({
            leadId: String(lead.id),
            email: lead.email,
          }),
        )}`
      : null

  return (
    <Html>
      <Head />
      <Preview>
        {subject ||
          `Thank you for your enquiry — ${brand.siteName ?? 'Satyakii Finadvisors'}`}
      </Preview>
      <Body style={{ background: '#F8FAFC', fontFamily: 'sans-serif' }}>
        <Container
          style={{
            background: '#FFFFFF',
            padding: '24px',
            borderRadius: 8,
            margin: '24px auto',
            maxWidth: 600,
          }}
        >
          <Heading style={{ fontSize: 20, color: '#1A2B6D', margin: 0 }}>
            Thank you for your enquiry
          </Heading>
          <Text style={{ color: '#475569' }}>Hi {lead.name ?? 'there'},</Text>
          <Text
            style={{
              color: '#334155',
              lineHeight: 1.6,
              whiteSpace: 'pre-line',
            }}
          >
            {opening}
          </Text>

          <Section
            style={{
              background: '#F1F5F9',
              padding: 16,
              borderRadius: 6,
              marginTop: 16,
            }}
          >
            <Text style={{ margin: 0, color: '#334155' }}>
              If you&apos;d like to speak with us sooner:
            </Text>
            {brand.contactPhone ? (
              <Text style={{ margin: '8px 0', color: '#334155' }}>
                📞{' '}
                <a href={`tel:${brand.contactPhone}`} style={{ color: '#1A2B6D' }}>
                  {brand.contactPhone}
                </a>
              </Text>
            ) : null}
            {brand.whatsappNumber ? (
              <Text style={{ margin: '8px 0', color: '#334155' }}>
                💬 WhatsApp:{' '}
                <a
                  href={`https://wa.me/${brand.whatsappNumber}`}
                  style={{ color: '#1A2B6D' }}
                >
                  {brand.whatsappNumber}
                </a>
              </Text>
            ) : null}
          </Section>

          <Hr style={{ margin: '24px 0' }} />

          <Section>
            <Heading
              as="h3"
              style={{ fontSize: 13, color: '#64748B', margin: 0, textTransform: 'uppercase' }}
            >
              Compliance
            </Heading>
            {principals.map((p) => (
              <Text key={p.name} style={{ margin: '4px 0', fontSize: 12, color: '#475569' }}>
                {p.name}
                {p.reg ? ` — SEBI Reg. ${p.reg}` : ''}
              </Text>
            ))}
            {compliance.llpRegistrationNumber ? (
              <Text style={{ margin: '4px 0', fontSize: 12, color: '#475569' }}>
                LLPIN: {compliance.llpRegistrationNumber}
              </Text>
            ) : null}
            {compliance.amfiArn ? (
              <Text style={{ margin: '4px 0', fontSize: 12, color: '#475569' }}>
                AMFI ARN: {compliance.amfiArn}
              </Text>
            ) : null}
            {compliance.irdaiRegistrationNumber ? (
              <Text style={{ margin: '4px 0', fontSize: 12, color: '#475569' }}>
                IRDAI: {compliance.irdaiRegistrationNumber}
              </Text>
            ) : null}
          </Section>

          {grievance.name || grievance.email ? (
            <Section style={{ marginTop: 16 }}>
              <Heading
                as="h3"
                style={{ fontSize: 13, color: '#64748B', margin: 0, textTransform: 'uppercase' }}
              >
                Grievance Officer
              </Heading>
              {grievance.name ? (
                <Text style={{ margin: '4px 0', fontSize: 12, color: '#475569' }}>
                  {grievance.name}
                </Text>
              ) : null}
              {grievance.email ? (
                <Text style={{ margin: '4px 0', fontSize: 12, color: '#475569' }}>
                  <a href={`mailto:${grievance.email}`}>{grievance.email}</a>
                </Text>
              ) : null}
              {grievance.phone ? (
                <Text style={{ margin: '4px 0', fontSize: 12, color: '#475569' }}>
                  {grievance.phone}
                </Text>
              ) : null}
            </Section>
          ) : null}

          <Hr style={{ margin: '24px 0' }} />

          <Text style={{ fontSize: 11, color: '#94A3B8', lineHeight: 1.5 }}>
            Your details are stored securely and used only to respond to this
            enquiry.{' '}
            {lead.consentMarketingGiven
              ? 'You also opted in for marketing updates — '
              : ''}
            {unsubscribeUrl ? (
              <>
                manage preferences{' '}
                <a href={unsubscribeUrl} style={{ color: '#1A2B6D' }}>
                  here
                </a>
                .
              </>
            ) : null}
          </Text>
          {grievance.email ? (
            <Text style={{ fontSize: 11, color: '#94A3B8', lineHeight: 1.5 }}>
              If you did not submit this enquiry or want to withdraw consent,
              contact{' '}
              <a href={`mailto:${grievance.email}`}>{grievance.email}</a>.
            </Text>
          ) : null}
        </Container>
      </Body>
    </Html>
  )
}

export default LeadAcknowledgementEmail
