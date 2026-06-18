import { BondCard } from '@/components/product/BondCard'
import { MFCard } from '@/components/product/MFCard'
import { OtherProductCard } from '@/components/product/OtherProductCard'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { getCompliance } from '@/lib/bonds-query'
import { getPayloadClient } from '@/lib/payload'
import { getSiteSettings } from '@/lib/site-settings'

type TagRef =
  | string
  | number
  | (Record<string, unknown> & { id?: string | number; name?: string })

export type FeaturedByTagBlockProps = {
  headline?: string | null
  subheadline?: string | null
  sourceCollection?: 'bonds' | 'mutual_funds' | 'other_products' | string | null
  tag?: TagRef | null
  maxItems?: number | null
  sortBy?: string | null
  viewAllLink?: string | null
}

const COLLECTION_BY_SOURCE: Record<string, string> = {
  bonds: 'bonds',
  mutual_funds: 'mutual-funds',
  other_products: 'other-products',
}

const SORT_BY_BONDS: Record<string, string> = {
  listingPriority: 'listingPriority',
  newest: '-createdAt',
  ytm_desc: '-ytmComputed',
  tenure_asc: 'tenureRemainingDays',
  yield_desc: '-ytmComputed',
}

const SORT_BY_MFS: Record<string, string> = {
  listingPriority: 'listingPriority',
  newest: '-createdAt',
}

const tagId = (t: TagRef | null | undefined): string | number | undefined => {
  if (t == null) return undefined
  if (typeof t === 'string' || typeof t === 'number') return t
  return t.id
}

async function fetchTagged(
  collection: string,
  tag: string | number,
  limit: number,
  sort?: string,
): Promise<Array<Record<string, unknown>>> {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: collection as 'bonds',
      where: {
        and: [
          { status: { equals: 'active' } },
          { tags: { in: [tag] } },
        ],
      },
      sort: sort ?? 'listingPriority',
      limit,
      depth: 2,
    })
    return res.docs as unknown as Array<Record<string, unknown>>
  } catch {
    return []
  }
}

export async function FeaturedByTagBlock(props: FeaturedByTagBlockProps) {
  const source = (props.sourceCollection ?? 'bonds') as string
  const collection = COLLECTION_BY_SOURCE[source]
  const tag = tagId(props.tag)
  if (!collection || tag === undefined) return null

  const settings = await getSiteSettings()
  // Silently hide the entire block when the source collection is gated off.
  if (collection === 'mutual-funds' && !settings.featuredBlocksRenderMF) {
    return null
  }
  if (
    collection === 'other-products' &&
    !settings.featuredBlocksRenderOtherProducts
  ) {
    return null
  }

  const limit = props.maxItems ?? 6
  const sort =
    collection === 'bonds'
      ? SORT_BY_BONDS[props.sortBy ?? 'listingPriority']
      : SORT_BY_MFS[props.sortBy ?? 'listingPriority']

  const [items, compliance] = await Promise.all([
    fetchTagged(collection, tag, limit, sort),
    getCompliance(),
  ])

  if (items.length === 0) return null

  return (
    <Section>
      <Container>
        <div className="flex items-end justify-between gap-4">
          <div>
            {props.headline ? (
              <h2 className="text-2xl sm:text-3xl font-semibold">{props.headline}</h2>
            ) : null}
            {props.subheadline ? (
              <p className="mt-1 text-sm text-muted">{props.subheadline}</p>
            ) : null}
          </div>
          {props.viewAllLink ? (
            <a
              href={props.viewAllLink}
              className="whitespace-nowrap text-sm font-medium text-primary hover:underline"
            >
              View all →
            </a>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            if (collection === 'bonds') {
              return (
                <BondCard
                  key={String(item.id)}
                  bond={item}
                  compliance={compliance as never}
                  variant="featured"
                />
              )
            }
            if (collection === 'mutual-funds') {
              return (
                <MFCard
                  key={String(item.id)}
                  mf={item}
                  compliance={compliance as never}
                  variant="featured"
                />
              )
            }
            return (
              <OtherProductCard
                key={String(item.id)}
                product={item as never}
                variant="featured"
              />
            )
          })}
        </div>
      </Container>
    </Section>
  )
}
