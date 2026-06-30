import type { Payload } from 'payload'

export type MaturityFilters = {
  months: number
  sort:
    | 'maturity_asc'
    | 'maturity_desc'
    | 'invested_asc'
    | 'invested_desc'
}

export type MaturityRow = {
  bondId: string | number
  displayName: string
  isin: string | null
  maturityDate: string
  daysToMaturity: number
  couponRate: number | null
  pricePerBond: number | null
  customerCount: number
  totalUnitsHeld: number
  totalValueHeld: number
  holders: Array<{
    customerId: string | number
    customerName: string
    units: number
    value: number
  }>
}

export const queryMaturityTracker = async (
  filters: MaturityFilters,
  payload: Payload,
): Promise<MaturityRow[]> => {
  const months = Math.min(12, Math.max(1, Math.round(filters.months)))
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const horizon = new Date(today)
  horizon.setMonth(horizon.getMonth() + months)

  const bondsRes = await payload.find({
    collection: 'bonds',
    where: {
      and: [
        { maturityDate: { greater_than_equal: today.toISOString() } },
        { maturityDate: { less_than_equal: horizon.toISOString() } },
      ],
    },
    depth: 0,
    limit: 500,
    pagination: false,
    sort: 'maturityDate',
  })

  const bondIds = bondsRes.docs.map(
    (b) => (b as { id: string | number }).id,
  )
  if (bondIds.length === 0) return []

  const invoicesRes = await payload.find({
    collection: 'invoices',
    where: {
      and: [
        { status: { equals: 'generated' } },
        { 'lineItems.linkedBond': { in: bondIds } },
      ],
    },
    depth: 1,
    limit: 5000,
    pagination: false,
  })

  type Holding = {
    units: number
    value: number
    customerId: string | number
    customerName: string
  }
  const perBond = new Map<string | number, Holding[]>()
  for (const inv of invoicesRes.docs as unknown as Array<
    Record<string, unknown>
  >) {
    const customer = inv.customer as
      | { id?: string | number; name?: string }
      | null
    if (!customer?.id) continue
    const lineItems = (inv.lineItems ?? []) as Array<Record<string, unknown>>
    for (const li of lineItems) {
      if (li.itemType !== 'existing_bond') continue
      const bondRef = li.linkedBond
      const bondId =
        typeof bondRef === 'object' && bondRef !== null
          ? (bondRef as { id?: string | number }).id
          : (bondRef as string | number | undefined)
      if (bondId == null || !bondIds.includes(bondId)) continue
      const list = perBond.get(bondId) ?? []
      list.push({
        units: Number(li.quantity) || 0,
        value: Number(li.lineTotal) || 0,
        customerId: customer.id,
        customerName: customer.name ?? '—',
      })
      perBond.set(bondId, list)
    }
  }

  const rows: MaturityRow[] = bondsRes.docs.map((b) => {
    const bond = b as unknown as Record<string, unknown>
    const id = bond.id as string | number
    const lots = perBond.get(id) ?? []
    const byCustomer = new Map<string | number, Holding>()
    for (const lot of lots) {
      const cur = byCustomer.get(lot.customerId) ?? {
        units: 0,
        value: 0,
        customerId: lot.customerId,
        customerName: lot.customerName,
      }
      cur.units += lot.units
      cur.value += lot.value
      byCustomer.set(lot.customerId, cur)
    }
    const holders = Array.from(byCustomer.values()).map((h) => ({
      customerId: h.customerId,
      customerName: h.customerName,
      units: h.units,
      value: +h.value.toFixed(2),
    }))
    const totalUnits = holders.reduce((s, h) => s + h.units, 0)
    const totalValue = +holders.reduce((s, h) => s + h.value, 0).toFixed(2)
    const maturity = bond.maturityDate as string
    const days = Math.floor(
      (new Date(maturity).getTime() - today.getTime()) / 86_400_000,
    )
    return {
      bondId: id,
      displayName: String(bond.displayName ?? '—'),
      isin: (bond.isin as string) ?? null,
      maturityDate: maturity,
      daysToMaturity: days,
      couponRate: (bond.couponRate as number) ?? null,
      pricePerBond: (bond.pricePerBond as number) ?? null,
      customerCount: holders.length,
      totalUnitsHeld: totalUnits,
      totalValueHeld: totalValue,
      holders,
    }
  })

  switch (filters.sort) {
    case 'maturity_asc':
      rows.sort((a, b) => a.daysToMaturity - b.daysToMaturity)
      break
    case 'maturity_desc':
      rows.sort((a, b) => b.daysToMaturity - a.daysToMaturity)
      break
    case 'invested_asc':
      rows.sort((a, b) => a.totalValueHeld - b.totalValueHeld)
      break
    case 'invested_desc':
      rows.sort((a, b) => b.totalValueHeld - a.totalValueHeld)
      break
  }
  return rows
}
