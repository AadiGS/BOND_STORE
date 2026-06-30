/**
 * Seeds sample customers + invoices to exercise the billing/CRM pipeline.
 * Idempotent: skips customers (by email) and invoices (by invoiceNumber)
 * that already exist.
 *
 * Usage:  pnpm seed:billing
 */
import 'dotenv/config'
import { getPayload } from 'payload'

import config from '../payload.config'
import { logger } from '../lib/logger'

type AnyDoc = Record<string, unknown>

const CUSTOMERS: Array<Record<string, unknown>> = [
  {
    name: 'Aanya Mehta',
    email: 'aanya.mehta@example.com',
    phone: '+91 98200 11122',
    panNumber: 'ABCPM1234A',
    billingAddress:
      '14B Sea Wind, Cuffe Parade\nMumbai 400005\nMaharashtra, India',
  },
  {
    name: 'Rohan Banerjee',
    email: 'rohan.banerjee@example.com',
    phone: '+91 98300 22334',
    panNumber: 'BNCPR5678B',
    billingAddress:
      '7 Camac Street, Flat 4A\nKolkata 700017\nWest Bengal, India',
  },
  {
    name: 'Sundar Family Office (HUF)',
    email: 'office@sundarfamily.example.com',
    phone: '+91 80000 99887',
    panNumber: 'AAGHS9999H',
    gstin: '29AAGHS9999H1Z5',
    billingAddress:
      'Sundar Towers, Level 11\nMG Road, Bengaluru 560001\nKarnataka, India',
    segmentManualOverride: true,
    segment: 'vip',
  },
]

async function findCustomerByEmail(payload: AnyDoc, email: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await (payload as any).find({
    collection: 'customers',
    where: { email: { equals: email } },
    limit: 1,
  })
  return res.docs[0] ?? null
}

async function ensureCustomers(payload: AnyDoc) {
  const created: AnyDoc[] = []
  for (const def of CUSTOMERS) {
    const email = def.email as string
    const existing = await findCustomerByEmail(payload, email)
    if (existing) {
      logger.info({ email }, 'seed-billing: customer exists, skipping')
      created.push(existing)
      continue
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = await (payload as any).create({
      collection: 'customers',
      data: def,
    })
    logger.info({ email, id: c.id }, 'seed-billing: customer created')
    created.push(c)
  }
  return created
}

async function findFirstBond(payload: AnyDoc) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await (payload as any).find({
    collection: 'bonds',
    limit: 1,
    sort: 'createdAt',
  })
  return res.docs[0] ?? null
}

async function invoiceExists(payload: AnyDoc, invoiceNumber: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await (payload as any).find({
    collection: 'invoices',
    where: { invoiceNumber: { equals: invoiceNumber } },
    limit: 1,
  })
  return res.totalDocs > 0
}

async function ensureInvoices(payload: AnyDoc, customers: AnyDoc[]) {
  const bond = await findFirstBond(payload)
  if (!bond) {
    logger.warn(
      'seed-billing: no bonds in DB — existing-bond invoice will be skipped. Run pnpm seed:bonds first.',
    )
  }

  const fixtures = [
    bond && customers[0]
      ? {
          marker: 'SEED-BILL-A',
          data: {
            invoiceNumber: 'SEED-BILL-A',
            invoiceDate: new Date(
              Date.now() - 30 * 86_400_000,
            ).toISOString(),
            customer: customers[0].id,
            productType: 'existing_bond',
            status: 'generated',
            lineItems: [
              {
                itemType: 'existing_bond',
                linkedBond: bond.id,
                itemName: bond.displayName ?? 'Listed bond',
                quantity: 10,
                unitPrice: bond.pricePerBond ?? 1000,
                commission: 1250,
              },
            ],
            taxes: { gstApplicable: false },
            notes: 'Seed invoice — existing listed bond example.',
          },
        }
      : null,

    customers[1]
      ? {
          marker: 'SEED-BILL-B',
          data: {
            invoiceNumber: 'SEED-BILL-B',
            invoiceDate: new Date(
              Date.now() - 14 * 86_400_000,
            ).toISOString(),
            customer: customers[1].id,
            productType: 'new_bond',
            status: 'generated',
            lineItems: [
              {
                itemType: 'new_bond',
                itemName: 'Indiabulls Housing 9.25% NCD (Series B)',
                quantity: 25,
                unitPrice: 1000,
                commission: 3125,
                newBondData: {
                  isin: 'INE148I07HK7',
                  issuerName: 'Indiabulls Housing Finance Ltd',
                  displayName: 'IHFL 9.25% Series B 2029',
                  couponRate: 9.25,
                  faceValue: 1000,
                  maturityDate: new Date('2029-09-30').toISOString(),
                  rating: 'AA',
                },
              },
            ],
            taxes: { gstApplicable: false },
            notes: 'Seed invoice — manual new-bond entry.',
          },
        }
      : null,

    customers[2]
      ? {
          marker: 'SEED-BILL-C',
          data: {
            invoiceNumber: 'SEED-BILL-C',
            invoiceDate: new Date(
              Date.now() - 2 * 86_400_000,
            ).toISOString(),
            customer: customers[2].id,
            productType: 'other_product',
            status: 'generated',
            lineItems: [
              {
                itemType: 'other_product',
                otherProductSubType: 'FD',
                itemName: 'HDFC Bank FD · 7.10% · 3 years',
                quantity: 1,
                unitPrice: 1_000_000,
                commission: 5000,
                extensibleFields: [
                  { label: 'FD No.', value: 'HDFC-FD-99X-0042' },
                  { label: 'Tenure', value: '36 months' },
                  { label: 'Rate', value: '7.10%' },
                ],
              },
              {
                itemType: 'other_product',
                otherProductSubType: 'Pre-IPO Equity',
                itemName: 'OYO Pre-IPO Pool · Series 3',
                quantity: 500,
                unitPrice: 4_200,
                commission: 42_000,
                extensibleFields: [
                  { label: 'Lot size', value: '500 shares' },
                  { label: 'Lock-in', value: '12 months post-listing' },
                ],
              },
            ],
            taxes: { gstApplicable: true, gstPercent: 18 },
            notes: 'Seed invoice — mixed other-product example with GST.',
          },
        }
      : null,
  ].filter(Boolean) as Array<{
    marker: string
    data: Record<string, unknown>
  }>

  for (const f of fixtures) {
    if (await invoiceExists(payload, f.marker)) {
      logger.info(
        { marker: f.marker },
        'seed-billing: invoice exists, skipping',
      )
      continue
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const inv = await (payload as any).create({
      collection: 'invoices',
      data: f.data,
    })
    logger.info(
      { marker: f.marker, id: inv.id, total: inv.grandTotal },
      'seed-billing: invoice created',
    )
  }
}

async function main() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payload = await getPayload({ config: config as any })
  logger.info('seed-billing: starting')
  const customers = await ensureCustomers(payload as unknown as AnyDoc)
  await ensureInvoices(payload as unknown as AnyDoc, customers)
  logger.info(
    'seed-billing: done — customer aggregates auto-updated by invoice hooks.',
  )
  process.exit(0)
}

main().catch((err) => {
  logger.error({ err }, 'seed-billing: FAILED')
  process.exit(1)
})
