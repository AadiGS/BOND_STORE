'use client'

import { Search } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { type FormEvent, useEffect, useState } from 'react'

const SORTS = [
  { value: 'featured', label: 'Featured (default)' },
  { value: 'ytm_desc', label: 'Highest YTM' },
  { value: 'tenure_asc', label: 'Shortest tenure' },
  { value: 'rating_desc', label: 'Highest rating' },
  { value: 'newest', label: 'Newest' },
  { value: 'closing_soon', label: 'Closing soon' },
]

export function BondsToolbar({ resultCount }: { resultCount: number }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') ?? '')

  useEffect(() => {
    setSearch(searchParams.get('search') ?? '')
  }, [searchParams])

  const submitSearch = (e: FormEvent) => {
    e.preventDefault()
    const next = new URLSearchParams(searchParams.toString())
    if (search) next.set('search', search)
    else next.delete('search')
    next.delete('page')
    router.push(`${pathname}?${next.toString()}`)
  }

  const setSort = (value: string) => {
    const next = new URLSearchParams(searchParams.toString())
    if (value && value !== 'featured') next.set('sort', value)
    else next.delete('sort')
    next.delete('page')
    router.push(`${pathname}?${next.toString()}`)
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted">
        {resultCount} result{resultCount === 1 ? '' : 's'}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <form onSubmit={submitSearch} className="flex items-center">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ISIN, issuer, name"
              className="w-full rounded border border-border bg-background py-1.5 pl-8 pr-3 text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:w-64"
            />
          </div>
        </form>
        <select
          value={searchParams.get('sort') ?? 'featured'}
          onChange={(e) => setSort(e.target.value)}
          className="rounded border border-border bg-background px-2 py-1.5 text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label="Sort bonds"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
