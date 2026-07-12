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

type MediaLike = { url?: string | null } | string | number | null | undefined

const mediaUrl = (m: MediaLike): string | undefined => {
  if (!m || typeof m === 'string' || typeof m === 'number') return undefined
  return m.url ?? undefined
}

const absoluteUrl = (url: string | undefined): string | undefined => {
  if (!url) return undefined
  return url.startsWith('http') ? url : `${siteUrl}${url}`
}

/**
 * `sameAs` is the schema.org signal that tells Google's Knowledge Graph (and
 * other entity-resolution systems, including what AI Overview / LLM answer
 * engines lean on) that this website and these social profiles describe the
 * SAME real-world entity. Without it, a well-established Instagram/LinkedIn
 * post can outrank or get quoted over the website for brand queries, because
 * nothing links them together as one entity. Populate Brand -> Social Links
 * in the admin for this to have any URLs to emit.
 */
export const organizationJsonLd = (
  compliance: AnyRecord | null | undefined,
  brand?: AnyRecord | null,
): AnyRecord => {
  const c = compliance ?? {}
  const b = brand ?? {}
  const grievance = (c.grievanceOfficer ?? {}) as AnyRecord
  const social = (b.socialLinks ?? {}) as AnyRecord
  const sameAs = [
    social.linkedin,
    social.twitter,
    social.instagram,
    social.facebook,
    social.youtube,
  ].filter((v): v is string => typeof v === 'string' && v.length > 0)
  const logo = absoluteUrl(mediaUrl(b.logoLight as MediaLike))

  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    name: 'Satyakii Finadvisors LLP',
    url: siteUrl,
    description:
      'Independent advisory for listed bonds, mutual funds, and fixed-income solutions. Registered sub-broker of Prudent Corporate; referral partner for SMC Global and Kedia Capital.',
    address: c.registeredAddress ?? undefined,
    logo: logo ?? undefined,
    foundingDate: '2024-10',
    founder: { '@type': 'Person', name: 'Saaransh Sonie' },
    sameAs: sameAs.length > 0 ? sameAs : undefined,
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

/**
 * FAQPage schema. AI Overview and other generative answer engines lean
 * heavily on FAQPage-marked Q&A for direct-answer summaries -- this is the
 * most reliable way to steer what gets quoted verbatim. `answerText` must be
 * plain text (see `extractPlainText` in lib/text-utils.ts for pulling it out
 * of a Lexical richText field). Returns null if there's nothing valid to
 * emit, so callers can skip rendering the <JsonLd> block entirely.
 */
export const faqPageJsonLd = (
  faqs: Array<{ question?: string | null; answerText?: string | null }>,
): AnyRecord | null => {
  const valid = faqs.filter(
    (f): f is { question: string; answerText: string } =>
      Boolean(f.question && f.answerText),
  )
  if (valid.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answerText },
    })),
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
