import { CompliancePostscript } from '@/components/layout/CompliancePostscript'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { BlockRenderer } from '@/components/shared/BlockRenderer'
import { getPayloadClient } from '@/lib/payload'
import { getPageBySlug } from '@/lib/pages'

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

  return (
    <>
      {page?.layout && page.layout.length > 0 ? (
        <BlockRenderer layout={page.layout} />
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
