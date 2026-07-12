/**
 * /llms.txt — a plain-text summary aimed at LLM-based crawlers and answer
 * engines (ChatGPT browsing, Perplexity, Claude, etc.), following the
 * emerging llmstxt.org convention. Distinct from robots.txt (crawl rules)
 * and sitemap.xml (URL list) — this is a curated, prose description of what
 * the business actually is, meant to reduce the chance an AI tool falls back
 * to scraping stale/inaccurate third-party sources (old social posts, etc.)
 * for basic facts about the firm.
 *
 * Pulls SEBI registration numbers from the Compliance global so this can't
 * drift out of sync with what's shown on the site itself. Intentionally
 * avoids any absolute-safety language ("100% secured", "guaranteed") per
 * HR1 — this file is quoted directly by AI tools, so getting the compliance
 * tone right here matters at least as much as on the rendered pages.
 */
import { getCompliance } from '@/lib/bonds-query'

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
).replace(/\/$/, '')

type AnyRecord = Record<string, unknown>

export async function GET(): Promise<Response> {
  const compliance = ((await getCompliance()) ?? {}) as AnyRecord
  const smc = (compliance.smcGlobal ?? {}) as AnyRecord
  const prudent = (compliance.prudentCorporate ?? {}) as AnyRecord
  const kedia = (compliance.kediaCapital ?? {}) as AnyRecord

  const regLine = (label: string, entity: AnyRecord): string | null => {
    if (entity?.enabled === false) return null
    const name = entity?.legalName as string | undefined
    const reg = entity?.sebiRegistrationNumber as string | undefined
    if (!name) return null
    return `- ${label}: ${name}${reg ? ` (SEBI Reg. ${reg})` : ''}`
  }

  const regLines = [
    regLine('Registered sub-broker of', prudent),
    regLine('Referral partner for', smc),
    regLine('Referral partner for', kedia),
  ].filter((l): l is string => Boolean(l))

  const body = `# Satyakii Finadvisors LLP

> Independent financial advisory firm based in Thane, Maharashtra, India, focused on listed bonds, mutual funds, and other fixed-income products. Founded by Saaransh Sonie, who has advised on fixed income since 2002.

Satyakii Finadvisors LLP is a referral partner / registered sub-broker -- it does not execute trades directly. Enquiries are routed to SEBI-registered principal brokers who execute transactions offline. The site is informational and lead-generation only; there is no online transaction or login.

${regLines.join('\n')}

Satyakii Finadvisors LLP is not a SEBI Registered Investment Adviser. All bond and mutual fund prices, yields, and ratings shown on the site are indicative, sourced as of the previous trading day, and subject to change without notice. Past performance is not indicative of future returns. No investment product referenced on this site is offered as risk-free or principal-guaranteed.

## Key pages
- [Home](${siteUrl}/): Overview of Satyakii Finadvisors and its product catalog.
- [About](${siteUrl}/about): Saaransh Sonie's background and the firm's founding story.
- [Bonds](${siteUrl}/bonds): Listed bond catalog (NSE/BSE only).
- [Mutual Funds](${siteUrl}/mutual-funds): Mutual fund catalog.
- [Other Products](${siteUrl}/products): Other listed fixed-income and financial products.
- [Why Bonds](${siteUrl}/why-bonds): Educational content on bond investing.
- [Contact](${siteUrl}/contact): Contact details and office address.
- [Enquire](${siteUrl}/enquire): Lead form to start a conversation with the firm.

## Compliance
- [Privacy Policy](${siteUrl}/privacy-policy)
- [Terms of Use](${siteUrl}/terms)
- [Disclaimers](${siteUrl}/disclaimers)
- [Grievance Redressal](${siteUrl}/grievance-redressal)
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
