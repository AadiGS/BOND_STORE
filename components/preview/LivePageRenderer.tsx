'use client'

import { useLivePreview } from '@payloadcms/live-preview-react'

import { ClientBlockRenderer } from './ClientBlockRenderer'

type Block = Record<string, unknown> & { blockType?: string }

type PageDoc = Record<string, unknown> & {
  id?: string | number
  layout?: Block[]
}

type Props = {
  initialPage: PageDoc
  serverURL: string
}

/**
 * Subscribes to Payload's live preview channel and renders block layout
 * reactively. Only mounted when ?live-preview=true is present in the URL.
 */
export function LivePageRenderer({ initialPage, serverURL }: Props) {
  const { data } = useLivePreview<PageDoc>({
    initialData: initialPage,
    serverURL,
    depth: 2,
  })
  return <ClientBlockRenderer layout={data?.layout ?? null} />
}
