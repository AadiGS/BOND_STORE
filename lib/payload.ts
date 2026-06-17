import { cache } from 'react'
import { getPayload } from 'payload'

import config from '@payload-config'

/**
 * React.cache-wrapped Payload client. Dedupes the init call per request
 * (Next 15 Server Components).
 */
export const getPayloadClient = cache(async () => getPayload({ config }))
