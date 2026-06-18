import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

type Lead = Record<string, unknown> & {
  id?: string | number
  name?: string
  email?: string
  phone?: string
  city?: string
  pinCode?: string
  investmentAmountRange?: string
  investmentHorizon?: string
  message?: string
  sourceProductType?: string
  sourceProductSlug?: string
  sourcePageUrl?: string
  referrerUrl?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmTerm?: string
  utmContent?: string
  sourceProductSnapshot?: Record<string, unknown>
  consentContactGiven?: boolean
  consentContactAt?: string
  consentMarketingGiven?: boolean
  consentMarketingAt?: string
  consentWhatsappGiven?: boolean
  consentWhatsappAt?: string
  ageConfirmed?: boolean
  consentVersion?: string
  submittedAt?: string
}

type Props = {
  lead: Lead
  brand: Record<string, unknown>
  compliance: Record<string, unknown>
  siteUrl: string
  /** Already-interpolated subject from EmailSettings (used for Preview text). */
  subject?: string
}

const AMOUNT_LABEL: Record<string, string> = {
  under_1l: 'Under ₹1 Lakh',
  '1l_5l': '₹1L – ₹5L',
  '5l_10l': '₹5L – ₹10L',
  '10l_25l': '₹10L – ₹25L',
  '25l_1cr': '₹25L – ₹1 Crore',
  above_1cr: 'Above ₹1 Crore',
}

const HORIZON_LABEL: Record<string, string> = {
  under_1y: 'Under 1 year',
  '1_3y': '1 – 3 years',
  '3_5y': '3 – 5 years',
  '5_10y': '5 – 10 years',
  above_10y: 'Above 10 years',
  not_sure: 'Not sure',
}

const PRODUCT_TYPE_LABEL: Record<string, string> = {
  bond: 'Bond',
  mutual_fund: 'Mutual Fund',
  other_product: 'Other Product',
  general: 'General enquiry',
}

const Row = ({ label, value }: { label: string; value?: React.ReactNode }) => {
  if (value === undefined || value === null || value === '') return null
  return (
    <Text style={{ margin: '4px 0', fontSize: 14 }}>
      <strong style={{ color: '#0F172A' }}>{label}:</strong>{' '}
      <span style={{ color: '#334155' }}>{value}</span>
    </Text>
  )
}

export function LeadNotificationEmail({ lead, siteUrl, subject }: Props) {
  const productLabel =
    lead.sourceProductSnapshot?.displayName ||
    lead.sourceProductSnapshot?.title ||
    (lead.sourceProductType === 'general' ? 'General enquiry' : 'a product')

  const adminUrl = lead.id ? `${siteUrl}/admin/collections/leads/${lead.id}` : ''
  const snapshot = lead.sourceProductSnapshot ?? null

  return (
    <Html>
      <Head />
      <Preview>
        {subject || `New enquiry: ${productLabel} — ${lead.name ?? ''}`}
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
            New enquiry — {productLabel as string}
          </Heading>
          <Text style={{ color: '#475569' }}>Hi Saaransh,</Text>
          <Text style={{ color: '#475569' }}>
            A new enquiry came in from your website. Quick summary:
          </Text>

          <Section
            style={{
              background: '#F1F5F9',
              padding: 16,
              borderRadius: 6,
              marginTop: 12,
            }}
          >
            <Heading
              as="h3"
              style={{ fontSize: 13, color: '#64748B', margin: 0, textTransform: 'uppercase' }}
            >
              Lead
            </Heading>
            <Row label="Name" value={lead.name} />
            <Row
              label="Email"
              value={
                lead.email ? <a href={`mailto:${lead.email}`}>{lead.email}</a> : null
              }
            />
            <Row
              label="Phone"
              value={
                lead.phone ? <a href={`tel:${lead.phone}`}>{lead.phone}</a> : null
              }
            />
            <Row
              label="City"
              value={
                [lead.city, lead.pinCode].filter(Boolean).join(' — ') || undefined
              }
            />
            <Row
              label="Investment amount"
              value={AMOUNT_LABEL[lead.investmentAmountRange ?? '']}
            />
            <Row
              label="Investment horizon"
              value={HORIZON_LABEL[lead.investmentHorizon ?? '']}
            />
            {lead.message ? (
              <>
                <Hr style={{ margin: '8px 0' }} />
                <Text style={{ fontSize: 13, color: '#475569', whiteSpace: 'pre-line' }}>
                  <strong>Message:</strong> {lead.message}
                </Text>
              </>
            ) : null}
          </Section>

          <Section style={{ marginTop: 16 }}>
            <Heading
              as="h3"
              style={{ fontSize: 13, color: '#64748B', margin: 0, textTransform: 'uppercase' }}
            >
              Source
            </Heading>
            <Row
              label="Product type"
              value={PRODUCT_TYPE_LABEL[lead.sourceProductType ?? '']}
            />
            <Row label="Slug" value={lead.sourceProductSlug} />
            <Row
              label="Page"
              value={
                lead.sourcePageUrl ? (
                  <a href={lead.sourcePageUrl}>{lead.sourcePageUrl}</a>
                ) : null
              }
            />
            <Row label="Referrer" value={lead.referrerUrl} />
            <Row label="UTM source" value={lead.utmSource} />
            <Row label="UTM medium" value={lead.utmMedium} />
            <Row label="UTM campaign" value={lead.utmCampaign} />
            <Row label="UTM term" value={lead.utmTerm} />
            <Row label="UTM content" value={lead.utmContent} />
          </Section>

          {snapshot && Object.keys(snapshot).length > 0 ? (
            <Section style={{ marginTop: 16 }}>
              <Heading
                as="h3"
                style={{ fontSize: 13, color: '#64748B', margin: 0, textTransform: 'uppercase' }}
              >
                What they saw at enquiry time
              </Heading>
              {Object.entries(snapshot).map(([k, v]) => (
                <Row key={k} label={k} value={String(v)} />
              ))}
            </Section>
          ) : null}

          <Section style={{ marginTop: 16 }}>
            <Heading
              as="h3"
              style={{ fontSize: 13, color: '#64748B', margin: 0, textTransform: 'uppercase' }}
            >
              Consent
            </Heading>
            <Row
              label="Contact"
              value={lead.consentContactGiven ? `Yes — ${lead.consentContactAt ?? ''}` : 'No'}
            />
            <Row
              label="Marketing"
              value={
                lead.consentMarketingGiven ? `Yes — ${lead.consentMarketingAt ?? ''}` : 'No'
              }
            />
            <Row
              label="WhatsApp"
              value={
                lead.consentWhatsappGiven ? `Yes — ${lead.consentWhatsappAt ?? ''}` : 'No'
              }
            />
            <Row label="18+ confirmed" value={lead.ageConfirmed ? 'Yes' : 'No'} />
            <Row label="Consent version" value={lead.consentVersion} />
          </Section>

          {adminUrl ? (
            <Section style={{ textAlign: 'center', marginTop: 24 }}>
              <Button
                href={adminUrl}
                style={{
                  background: '#1A2B6D',
                  color: '#FFFFFF',
                  padding: '10px 20px',
                  borderRadius: 4,
                  textDecoration: 'none',
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                Open this lead in admin
              </Button>
            </Section>
          ) : null}

          <Hr style={{ margin: '24px 0' }} />
          <Text style={{ fontSize: 11, color: '#94A3B8' }}>
            Sent by Satyakii website. Lead ID: {String(lead.id ?? '—')}.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default LeadNotificationEmail
