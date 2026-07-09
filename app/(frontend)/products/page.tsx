import type { Metadata } from 'next'
import Link from 'next/link'

import { OtherProductsPage } from '@/components/marketing/OtherProductsPage'
import { OtherProductCard } from '@/components/product/OtherProductCard'
import { ProductsFilterSidebar } from '@/components/product/ProductsFilterSidebar'
import { Container } from '@/components/shared/Container'
import { Section } from '@/components/shared/Section'
import {
  PRODUCT_CATEGORY_LABEL,
  queryProducts,
} from '@/lib/products-query'
import { getSiteSettings } from '@/lib/site-settings'

// Always SSR — admin edits to the `more-products` Page show up without a redeploy.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Other Products | Satyakii Finadvisors',
  description:
    'Fixed deposits, Pre-IPO equity, insurance, loans and estate planning — available through our partner providers.',
}

const parseCsv = (v: string | undefined): string[] =>
  v ? v.split(',').filter(Boolean) : []

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function ProductsListingPage({ searchParams }: Props) {
  const settings = await getSiteSettings()

  // Catalog disabled → render the bespoke marketing page (Phase 15).
  // We DO NOT pull from the Pages collection here. Saaransh cannot edit
  // this page from admin — to change copy, the developer edits
  // components/marketing/OtherProductsPage.tsx. See docs/admin-guide.md.
  if (!settings.otherProductsListingEnabled) {
    return <OtherProductsPage />
  }

  const sp = await searchParams
  const get = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined
  const category = parseCsv(get('category'))
  const provider = parseCsv(get('provider'))

  const { docs } = await queryProducts({ category, provider })

  const allRes = await queryProducts({})
  const providerSet = new Set<string>()
  for (const p of allRes.docs) {
    const name = (p.provider as { providerName?: string } | undefined)?.providerName
    if (name) providerSet.add(name)
  }
  const providers = Array.from(providerSet).sort()

  const groups = new Map<string, typeof docs>()
  for (const p of docs) {
    const cat = (p.productCategory as string) || 'other'
    if (!groups.has(cat)) groups.set(cat, [])
    groups.get(cat)!.push(p)
  }

  return (
    <>
      <Section pad="sm" className="border-b border-border bg-foreground/[0.02]">
        <Container>
          <nav aria-label="Breadcrumb" className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> / Other Products
          </nav>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Other Products</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            FDs, Pre-IPO equity, insurance, loans, and estate planning — available through partner providers.
          </p>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_1fr]">
            <ProductsFilterSidebar providers={providers} />
            <div className="space-y-10">
              {groups.size === 0 ? (
                <div className="rounded-[var(--radius)] border border-dashed border-border bg-foreground/[0.02] p-12 text-center">
                  <p className="text-sm text-muted">No products match your filters.</p>
                  <div className="mt-4">
                    <Link href="/products" className="text-sm font-medium text-primary hover:underline">
                      Clear filters
                    </Link>
                  </div>
                </div>
              ) : (
                Array.from(groups.entries()).map(([cat, items]) => (
                  <section key={cat}>
                    <h2 className="text-xl font-semibold">
                      {PRODUCT_CATEGORY_LABEL[cat] ?? cat}
                    </h2>
                    <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {items.map((p) => (
                        <OtherProductCard key={String(p.id)} product={p as never} />
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
