import type { Metadata } from 'next'

import { WhyBondsPage } from '@/components/marketing/WhyBondsPage'

export const metadata: Metadata = {
  title: 'Why Bonds | Satyakii Finadvisors',
  description:
    'Bonds offer indicative yield, defined cashflow, and a defined ending. A plain-English guide to listed bonds in India, the risks, and how we work.',
}

export default function WhyBondsRoute() {
  return <WhyBondsPage />
}
