import type { Metadata } from 'next'
import { getServerSideURL } from './getURL'
import { academyConfig } from '@/config/academy.config'

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: academyConfig.tagline,
  images: [
    {
      url: `${getServerSideURL()}/website-template-OG.webp`,
      width: 1200,
      height: 630,
      alt: academyConfig.name,
    },
  ],
  siteName: academyConfig.name,
  title: academyConfig.name,
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
