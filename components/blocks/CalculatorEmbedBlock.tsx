import { FDvsBondCalculator } from '@/components/calculators/FDvsBondCalculator'
import { YTMCalculator } from '@/components/calculators/YTMCalculator'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Card, CardBody, CardTitle } from '@/components/ui/card'
import { getPayloadClient } from '@/lib/payload'

export type CalculatorEmbedBlockProps = {
  headline?: string | null
  subheadline?: string | null
  calculatorType?: string | null
}

const TYPE_LABEL: Record<string, string> = {
  ytm: 'YTM',
  fd_vs_bond: 'FD vs Bond',
  sip: 'SIP',
  lumpsum: 'Lumpsum',
  tax_savings_54ec: 'Tax Savings (54EC)',
}

async function getStandardBondDisclaimer(): Promise<unknown> {
  try {
    const payload = await getPayloadClient()
    const lb = (await payload.findGlobal({ slug: 'legal-blocks' })) as {
      standardBondDisclaimer?: unknown
    }
    return lb.standardBondDisclaimer ?? null
  } catch {
    return null
  }
}

/**
 * Server-side wrapper that picks the right interactive calculator based on
 * block.calculatorType. The interactive calculators themselves are client
 * components rendered below.
 */
export async function CalculatorEmbedBlock(props: CalculatorEmbedBlockProps) {
  const type = props.calculatorType ?? ''

  if (type === 'ytm') {
    const disclaimer = await getStandardBondDisclaimer()
    return (
      <Section>
        <Container size="medium">
          <YTMCalculator
            headline={props.headline}
            subheadline={props.subheadline}
            disclaimer={disclaimer}
          />
        </Container>
      </Section>
    )
  }

  if (type === 'fd_vs_bond') {
    return (
      <Section>
        <Container size="medium">
          <FDvsBondCalculator
            headline={props.headline}
            subheadline={props.subheadline}
          />
        </Container>
      </Section>
    )
  }

  // Placeholder for calculator types not yet implemented in this phase.
  const label = TYPE_LABEL[type] || type
  return (
    <Section>
      <Container size="medium">
        <Card>
          <CardTitle>
            {props.headline || `${label || 'Calculator'} calculator`}
          </CardTitle>
          <CardBody>
            <p>
              The {label || 'requested'} calculator is not yet available on
              this site. Output, when available, will be indicative only.
            </p>
            {props.subheadline ? (
              <p className="mt-2">{props.subheadline}</p>
            ) : null}
          </CardBody>
        </Card>
      </Container>
    </Section>
  )
}
