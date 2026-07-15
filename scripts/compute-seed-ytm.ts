/**
 * Standalone YTM preview for the seed bonds. Mirrors scripts/seed-bonds.ts's
 * inputs without touching the database. Run with: pnpm tsx scripts/compute-seed-ytm.ts
 */
import {
  calculateAccruedInterest,
  calculateCurrentYield,
  calculateYTM,
  type CouponFrequency,
  getSettlementDate,
} from '../lib/bond-math'

const today = new Date()
const offsetDays = (n: number) => {
  const d = new Date(today)
  d.setDate(d.getDate() + n)
  return d
}
// Single shared settlement helper — never compute T+2 independently.
const settlement = getSettlementDate()

const FREQUENCY_MONTHS: Record<CouponFrequency, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  annual: 12,
}

const addMonths = (d: Date, months: number) => {
  const out = new Date(d)
  const day = out.getDate()
  out.setDate(1)
  out.setMonth(out.getMonth() + months)
  const lastDay = new Date(out.getFullYear(), out.getMonth() + 1, 0).getDate()
  out.setDate(Math.min(day, lastDay))
  return out
}

const bonds = [
  {
    isin: 'INE414G07AZ3',
    name: 'Muthoot Finance NCD Series VIII',
    faceValue: 1000,
    pricePerBond: 1021,
    couponRate: 9.25,
    couponFrequency: 'annual' as CouponFrequency,
    firstCouponDate: new Date('2025-10-15'),
    maturityDate: offsetDays(900),
  },
  {
    isin: 'INE020B07JE5',
    name: 'REC Limited NCD',
    faceValue: 1000,
    pricePerBond: 1050,
    couponRate: 8.5,
    couponFrequency: 'semi_annual' as CouponFrequency,
    firstCouponDate: new Date('2023-07-15'),
    maturityDate: offsetDays(1800),
  },
  {
    isin: 'INE148I07HK7',
    name: 'Indiabulls Housing Finance NCD',
    faceValue: 1000,
    pricePerBond: 1000,
    couponRate: 11.06,
    couponFrequency: 'monthly' as CouponFrequency,
    firstCouponDate: offsetDays(0),
    maturityDate: offsetDays(492),
  },
]

for (const b of bonds) {
  const ytm = calculateYTM({
    faceValue: b.faceValue,
    pricePerBond: b.pricePerBond,
    couponRate: b.couponRate,
    couponFrequency: b.couponFrequency,
    settlementDate: settlement,
    maturityDate: b.maturityDate,
    firstCouponDate: b.firstCouponDate,
  })
  const cy = calculateCurrentYield({
    couponRate: b.couponRate,
    faceValue: b.faceValue,
    pricePerBond: b.pricePerBond,
  })
  const monthsPerPeriod = FREQUENCY_MONTHS[b.couponFrequency]
  const lastCoupon = addMonths(b.firstCouponDate, -monthsPerPeriod)
  const acc = calculateAccruedInterest({
    faceValue: b.faceValue,
    couponRate: b.couponRate,
    couponFrequency: b.couponFrequency,
    lastCouponDate: lastCoupon,
    settlementDate: settlement,
  })
  console.log(
    `${b.isin}  ${b.name.padEnd(38)}  YTM=${ytm.toFixed(4)}%  CY=${cy?.toFixed(4) ?? 'n/a'}%  Accrued=${acc?.toFixed(2) ?? 'n/a'} INR`,
  )
}
