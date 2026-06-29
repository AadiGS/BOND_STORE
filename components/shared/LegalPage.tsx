import { CompliancePostscript } from '@/components/layout/CompliancePostscript'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { getPayloadClient } from '@/lib/payload'
import { getPageBySlug } from '@/lib/pages'
import { substituteInLayout } from '@/lib/template-tokens'

type Props = {
  slug: string
  title: string
  fallbackBody: React.ReactNode
}

async function getCompliance() {
  try {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({ slug: 'compliance' })) as unknown as Record<
      string,
      unknown
    >
  } catch {
    return null
  }
}

export async function LegalPage({ slug, title, fallbackBody }: Props) {
  const [page, compliance] = await Promise.all([
    getPageBySlug(slug),
    getCompliance(),
  ])

  // Resolve {{compliance.*}} and {{lastUpdated}} tokens against the live
  // Compliance global so admin edits flow to the public page without
  // re-running the seed. Unresolved tokens stay literal — that's the
  // signal for editors to fill missing Compliance fields.
  const pageUpdatedAt =
    (page as { updatedAt?: string | Date } | null)?.updatedAt
  const resolvedLayout =
    page?.layout && page.layout.length > 0
      ? substituteInLayout(page.layout, {
          compliance,
          lastUpdated: pageUpdatedAt ? new Date(pageUpdatedAt) : null,
        })
      : null

  return (
    <>
      {resolvedLayout ? (
        <BlockRenderer layout={resolvedLayout} />
      ) : (
        <Section>
          <Container size="medium">
            <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
            <div className="mt-6 text-foreground">{fallbackBody}</div>
          </Container>
        </Section>
      )}
      <Section pad="md">
        <Container size="medium">
          <CompliancePostscript compliance={compliance} variant="legal" />
        </Container>
      </Section>
    </>
  )
}
