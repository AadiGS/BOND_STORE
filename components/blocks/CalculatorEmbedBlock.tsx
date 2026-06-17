import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { Card, CardBody, CardTitle } from '@/components/ui/card'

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

export function CalculatorEmbedBlock(props: CalculatorEmbedBlockProps) {
  const label =
    TYPE_LABEL[props.calculatorType ?? ''] || props.calculatorType || ''
  return (
    <Section>
      <Container size="medium">
        <Card>
          <CardTitle>
            {props.headline || `${label} calculator`}
          </CardTitle>
          <CardBody>
            <p>
              Interactive {label || 'calculator'} coming in Phase 10. Results
              shown will be indicative only, based on the inputs you provide.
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
