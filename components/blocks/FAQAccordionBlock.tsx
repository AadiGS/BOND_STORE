import { Container } from '@/components/shared/Container'
import { RichTextRenderer } from '@/components/shared/RichTextRenderer'
import { Section } from '@/components/shared/Section'
import { JsonLd } from '@/components/seo/JsonLd'
import { Accordion, type AccordionItem } from '@/components/ui/accordion'
import { faqPageJsonLd } from '@/lib/structured-data'
import { extractPlainText } from '@/lib/text-utils'
import { getPayloadClient } from '@/lib/payload'

type FaqRef = string | number | { id?: string | number; question?: string; answer?: unknown }

export type FAQAccordionBlockProps = {
  headline?: string | null
  subheadline?: string | null
  source?: 'manual' | 'from_collection' | null
  faqs?: FaqRef[] | null
  manualFAQs?: Array<{ question?: string | null; answer?: unknown }> | null
  allowMultipleOpen?: boolean | null
  defaultOpen?: number | null
}

const resolveId = (r: FaqRef): string | number | null => {
  if (typeof r === 'string' || typeof r === 'number') return r
  return r.id ?? null
}

async function fetchFaqs(
  refs: FaqRef[] | null | undefined,
): Promise<Array<{ id: string | number; question: string; answer: unknown }>> {
  if (!refs || refs.length === 0) return []
  const populated = refs.filter(
    (r): r is { id: string | number; question?: string; answer?: unknown } =>
      typeof r === 'object' && r !== null && 'question' in r,
  )
  const missing = refs.filter(
    (r): r is string | number =>
      typeof r === 'string' || typeof r === 'number',
  )
  const ready = populated.map((p) => ({
    id: p.id!,
    question: p.question ?? '',
    answer: p.answer,
  }))
  if (missing.length === 0) return ready
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'faqs',
      where: { id: { in: missing } },
      limit: missing.length,
    })
    return [
      ...ready,
      ...(res.docs as unknown as Array<Record<string, unknown>>).map((d) => ({
        id: d.id as string | number,
        question: (d.question as string) ?? '',
        answer: d.answer,
      })),
    ]
  } catch {
    return ready
  }
}

export async function FAQAccordionBlock(props: FAQAccordionBlockProps) {
  let rawFaqs: Array<{ id: string | number; question: string; answer: unknown }> = []
  if (props.source === 'manual') {
    rawFaqs = (props.manualFAQs ?? [])
      .filter((m) => m.question)
      .map((m, i) => ({ id: i, question: m.question!, answer: m.answer }))
  } else {
    rawFaqs = await fetchFaqs(props.faqs)
  }

  const items: AccordionItem[] = rawFaqs.map((f) => ({
    id: f.id,
    title: f.question,
    content: <RichTextRenderer content={f.answer} />,
  }))

  // Same Q&A feeds the visible accordion and the FAQPage schema -- the
  // schema is what AI Overview / LLM answer engines lean on for direct-
  // answer summaries, so keeping them in sync matters more than usual.
  const faqJsonLd = faqPageJsonLd(
    rawFaqs.map((f) => ({
      question: f.question,
      answerText: extractPlainText(f.answer),
    })),
  )

  if (items.length === 0 && !props.headline) return null

  return (
    <Section>
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}
      <Container size="medium">
        {props.headline ? (
          <h2 className="text-2xl sm:text-3xl font-semibold">
            {props.headline}
          </h2>
        ) : null}
        {props.subheadline ? (
          <p className="mt-2 text-muted">{props.subheadline}</p>
        ) : null}
        {items.length > 0 ? (
          <div className="mt-6">
            <Accordion
              items={items}
              allowMultiple={props.allowMultipleOpen ?? false}
              defaultOpenIndex={props.defaultOpen ?? -1}
            />
          </div>
        ) : null}
      </Container>
    </Section>
  )
}

// Resolve unused-binding lint for the imported helper if dynamic import order needed.
void resolveId
