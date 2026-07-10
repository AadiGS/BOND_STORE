/**
 * Schema.org structured-data builders.
 *
 * Each builder returns a plain object suitable for <JsonLd>.
 * Yields / rates / prices are explicitly marked "indicative" in the data
 * to align with HR3 (the marker is also shown visually on the rendered page).
 */

type AnyRecord = Record<string, unknown>

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
).replace(/\/$/, '')

export const organizationJsonLd = (
  compliance: AnyRecord | null | undefined,
): AnyRecord => {
  const c = compliance ?? {}
  const grievance = (c.grievanceOfficer ?? {}) as AnyRecord
  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    name: 'Satyakii Finadvisors LLP',
    url: siteUrl,
    description:
      'Independent advisory for listed bonds, mutual funds, and fixed-income solutions. Registered sub-broker of Prudent Corporate; referral partner for SMC Global and Kedia Capital.',
    address: c.registeredAddress ?? undefined,
    contactPoint: grievance?.email
      ? {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          email: grievance.email,
          telephone: grievance.phone ?? undefined,
          areaServed: 'IN',
          availableLanguage: ['English', 'Hindi'],
        }
      : undefined,
  }
}

export const bondJsonLd = (bond: AnyRecord): AnyRecord => {
  const issuer = (bond.issuer && typeof bond.issuer === 'object'
    ? (bond.issuer as AnyRecord).name
    : undefined) as string | undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialProduct',
    category: 'Bond',
    name: bond.displayName,
    description: bond.metaDescription ?? bond.briefDescription,
    identifier: bond.isin,
    url: `${siteUrl}/bonds/${bond.slug ?? ''}`,
    provider: issuer
      ? { '@type': 'Organization', name: issuer }
      : undefined,
    interestRate: bond.couponRate
      ? {
          '@type': 'QuantitativeValue',
          value: bond.couponRate,
          unitText: 'percent per annum (indicative)',
        }
      : undefined,
    // YTM expressed as additionalProperty so consumers can read it without
    // confusing coupon and yield. Marked indicative in unitText.
    additionalProperty: bond.ytmComputed
      ? [
          {
            '@type': 'PropertyValue',
            name: 'Yield to Maturity',
            value: bond.ytmComputed,
            unitText: 'percent per annum (indicative)',
          },
        ]
      : undefined,
    termsOfService: `${siteUrl}/disclaimers`,
    feesAndCommissionsSpecification: `${siteUrl}/disclaimers`,
  }
}

export const mutualFundJsonLd = (mf: AnyRecord): AnyRecord => {
  const amc = (mf.amc && typeof mf.amc === 'object'
    ? (mf.amc as AnyRecord).name
    : undefined) as string | undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialProduct',
    category: 'Mutual Fund',
    name: mf.schemeName,
    description: mf.metaDescription ?? mf.objective,
    identifier: mf.schemeCode,
    url: `${siteUrl}/mutual-funds/${mf.slug ?? ''}`,
    provider: amc ? { '@type': 'Organization', name: amc } : undefined,
    additionalProperty: [
      mf.returns1Y && {
        '@type': 'PropertyValue',
        name: '1-Year Return',
        value: mf.returns1Y,
        unitText: 'percent (indicative, historical, past performance is not indicative of future returns)',
      },
      mf.expenseRatio && {
        '@type': 'PropertyValue',
        name: 'Expense Ratio',
        value: mf.expenseRatio,
        unitText: 'percent per annum',
      },
    ].filter(Boolean),
    termsOfService: `${siteUrl}/disclaimers`,
  }
}

export const insightArticleJsonLd = (insight: AnyRecord): AnyRecord => {
  const author = (insight.author && typeof insight.author === 'object'
    ? insight.author as AnyRecord
    : null)
  const cover = (insight.coverImage && typeof insight.coverImage === 'object'
    ? insight.coverImage as AnyRecord
    : null)
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: insight.title,
    description: insight.excerpt,
    image: cover?.url ?? undefined,
    datePublished: insight.publishedAt ?? undefined,
    dateModified: insight.updatedAt ?? insight.publishedAt ?? undefined,
    author: author?.name
      ? { '@type': 'Person', name: author.name }
      : undefined,
    publisher: {
      '@type': 'Organization',
      name: 'Satyakii Finadvisors LLP',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${siteUrl}/insights/${insight.slug ?? ''}`,
    },
  }
}
