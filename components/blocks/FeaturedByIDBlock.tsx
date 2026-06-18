import { BondCard } from '@/components/product/BondCard'
import { MFCard } from '@/components/product/MFCard'
import { OtherProductCard } from '@/components/product/OtherProductCard'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import { getCompliance } from '@/lib/bonds-query'
import { getPayloadClient } from '@/lib/payload'
import { getSiteSettings } from '@/lib/site-settings'

type Ref =
  | string
  | number
  | (Record<string, unknown> & { id?: string | number })

export type FeaturedByIDBlockProps = {
  headline?: string | null
  subheadline?: string | null
  bonds?: Ref[] | null
  mutualFunds?: Ref[] | null
  otherProducts?: Ref[] | null
}

type Picked =
  | { kind: 'bond'; doc: Record<string, unknown> }
  | { kind: 'mf'; doc: Record<string, unknown> }
  | { kind: 'other'; doc: Record<string, unknown> }

const isObj = (r: Ref): r is Record<string, unknown> & { id?: string | number } =>
  typeof r === 'object' && r !== null

const resolveId = (r: Ref): string | number | undefined => {
  if (typeof r === 'string' || typeof r === 'number') return r
  return r.id
}

async function fetchByIds(
  collection: 'bonds' | 'mutual-funds' | 'other-products',
  ids: Array<string | number>,
): Promise<Array<Record<string, unknown>>> {
  if (ids.length === 0) return []
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection,
      where: { id: { in: ids } },
      limit: ids.length,
      depth: 2,
    })
    return res.docs as unknown as Array<Record<string, unknown>>
  } catch {
    return []
  }
}

const orderById = (
  docs: Array<Record<string, unknown>>,
  desired: Array<string | number>,
): Array<Record<string, unknown>> => {
  const byId = new Map<string, Record<string, unknown>>()
  for (const d of docs) byId.set(String(d.id), d)
  return desired
    .map((id) => byId.get(String(id)))
    .filter((d): d is Record<string, unknown> => Boolean(d))
}

export async function FeaturedByIDBlock(props: FeaturedByIDBlockProps) {
  const bondsRefs = props.bonds ?? []
  const mfsRefs = props.mutualFunds ?? []
  const otherRefs = props.otherProducts ?? []

  // Some refs may already be populated (depth>=1 from Payload).
  const collectIds = (refs: Ref[]): Array<string | number> => {
    const ids: Array<string | number> = []
    for (const r of refs) {
      const id = resolveId(r)
      if (id !== undefined) ids.push(id)
    }
    return ids
  }

  const populated = (refs: Ref[]): Array<Record<string, unknown>> => {
    return refs.filter(isObj).filter((r) => Object.keys(r).length > 1) as Array<
      Record<string, unknown>
    >
  }

  const [bondsFetched, mfsFetched, otherFetched, compliance] = await Promise.all([
    fetchByIds('bonds', collectIds(bondsRefs)).then((docs) => {
      const have = new Set(populated(bondsRefs).map((d) => String(d.id)))
      return [...populated(bondsRefs), ...docs.filter((d) => !have.has(String(d.id)))]
    }),
    fetchByIds('mutual-funds', collectIds(mfsRefs)).then((docs) => {
      const have = new Set(populated(mfsRefs).map((d) => String(d.id)))
      return [...populated(mfsRefs), ...docs.filter((d) => !have.has(String(d.id)))]
    }),
    fetchByIds('other-products', collectIds(otherRefs)).then((docs) => {
      const have = new Set(populated(otherRefs).map((d) => String(d.id)))
      return [...populated(otherRefs), ...docs.filter((d) => !have.has(String(d.id)))]
    }),
    getCompliance(),
  ])

  // Preserve original pick order across all three lists, then concat by type.
  const orderedBonds = orderById(bondsFetched, collectIds(bondsRefs))
  const orderedMfs = orderById(mfsFetched, collectIds(mfsRefs))
  const orderedOther = orderById(otherFetched, collectIds(otherRefs))

  const settings = await getSiteSettings()
  const items: Picked[] = [
    ...orderedBonds.map((doc) => ({ kind: 'bond' as const, doc })),
    ...(settings.featuredBlocksRenderMF
      ? orderedMfs.map((doc) => ({ kind: 'mf' as const, doc }))
      : []),
    ...(settings.featuredBlocksRenderOtherProducts
      ? orderedOther.map((doc) => ({ kind: 'other' as const, doc }))
      : []),
  ]

  if (items.length === 0) return null

  return (
    <Section>
      <Container>
        {props.headline ? (
          <h2 className="text-2xl sm:text-3xl font-semibold">{props.headline}</h2>
        ) : null}
        {props.subheadline ? (
          <p className="mt-1 text-sm text-muted">{props.subheadline}</p>
        ) : null}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => {
            if (item.kind === 'bond') {
              return (
                <BondCard
                  key={`b-${String(item.doc.id ?? i)}`}
                  bond={item.doc}
                  compliance={compliance as never}
                  variant="featured"
                />
              )
            }
            if (item.kind === 'mf') {
              return (
                <MFCard
                  key={`m-${String(item.doc.id ?? i)}`}
                  mf={item.doc}
                  compliance={compliance as never}
                  variant="featured"
                />
              )
            }
            return (
              <OtherProductCard
                key={`o-${String(item.doc.id ?? i)}`}
                product={item.doc as never}
                variant="featured"
              />
            )
          })}
        </div>
      </Container>
    </Section>
  )
}
