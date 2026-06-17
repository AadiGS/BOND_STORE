import { BondCard } from '@/components/product/BondCard'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { getCompliance } from '@/lib/bonds-query'
import { getPayloadClient } from '@/lib/payload'

type Tag = {
  id: string | number
  name?: string
  description?: string
  sortOrder?: number
}

async function getFeaturedTags(): Promise<Tag[]> {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'tags',
      where: {
        and: [
          { sortOrder: { less_than: 50 } },
          { appliesTo: { in: ['bonds', 'all'] } },
        ],
      },
      sort: 'sortOrder',
      limit: 5,
    })
    return res.docs as unknown as Tag[]
  } catch {
    return []
  }
}

async function getBondsByTag(tagId: string | number) {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'bonds',
      where: {
        and: [
          { status: { equals: 'active' } },
          { tags: { in: [tagId] } },
        ],
      },
      sort: 'listingPriority',
      limit: 8,
      depth: 2,
    })
    return res.docs as unknown as Array<Record<string, unknown>>
  } catch {
    return []
  }
}

export async function BondsFeaturedTagSections() {
  const tags = await getFeaturedTags()
  if (tags.length === 0) return null
  const compliance = await getCompliance()

  // Fetch in parallel.
  const sets = await Promise.all(
    tags.map(async (tag) => ({ tag, bonds: await getBondsByTag(tag.id) })),
  )
  const nonEmpty = sets.filter((s) => s.bonds.length > 0)
  if (nonEmpty.length === 0) return null

  return (
    <Section pad="md" className="border-b border-border">
      <Container>
        <div className="space-y-10">
          {nonEmpty.map(({ tag, bonds }) => (
            <div key={String(tag.id)}>
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-xl sm:text-2xl font-semibold">
                  {tag.name}
                </h2>
                {tag.description ? (
                  <p className="hidden text-sm text-muted sm:block">
                    {tag.description}
                  </p>
                ) : null}
              </div>
              <div
                className="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
                role="region"
                aria-label={`${tag.name} bonds`}
              >
                {bonds.map((b) => (
                  <div
                    key={String(b.id)}
                    className="w-[min(90vw,28rem)] flex-shrink-0 snap-start"
                  >
                    <BondCard
                      bond={b}
                      compliance={compliance as never}
                      variant="featured"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  )
}
