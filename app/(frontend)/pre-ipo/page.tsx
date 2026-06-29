/**
 * /pre-ipo route — deprecated as of Phase 13.
 *
 * Pre-IPO content has been folded into the Other Products page at /products
 * (see the "Pre-IPO equity" section there). This handler issues a permanent
 * 308 redirect so any bookmarks, inbound links, or search-engine indexes
 * land on the new home. The page can be deleted entirely once external
 * references have aged out.
 *
 * `next/navigation.permanentRedirect` issues a 308 (Permanent Redirect) which
 * preserves the request method and is the SEO-correct status for moved
 * content. The route is force-dynamic so the redirect is always live (not
 * cached against an old build).
 */

import { permanentRedirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default function PreIPORedirect(): never {
  permanentRedirect('/products')
}
