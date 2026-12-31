import type { Metadata } from 'next'

import type { Media, Page, Post, Config } from '../payload-types'

import { academyMetadata } from './academyMetadata'
import { academyConfig } from '@/config/academy.config'
import { getServerSideURL } from './getURL'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const serverUrl = getServerSideURL()

  let url = serverUrl + '/chanakkya-hero.webp'

  if (image && typeof image === 'object' && 'url' in image) {
    const ogUrl = image.sizes?.og?.url

    const imageUrl = ogUrl || image.url
    if (imageUrl) url = new URL(imageUrl, serverUrl).href
  }

  return url
}

export const generateMeta = async (args: {
  posts?: boolean
  doc: Partial<Page> | Partial<Post> | null
}): Promise<Metadata> => {
  const { doc } = args

  const ogImage = getImageURL(doc?.meta?.image)

  if (!doc) return { robots: { index: false } }
  const slug = encodeURIComponent(doc.slug || '')
  const path = args.posts ? '/posts/' + slug : slug === 'home' ? '/' : '/' + slug
  const suffix = ' | ' + academyConfig.name
  const rawTitle = doc.meta?.title || doc.title || academyConfig.name
  const title = rawTitle.endsWith(suffix) ? rawTitle.slice(0, -suffix.length) : rawTitle
  const meta = academyMetadata(path, title, doc.meta?.description || academyConfig.tagline)
  const images = [{ url: ogImage, alt: title }]
  return {
    ...meta,
    openGraph: { ...meta.openGraph, images },
    twitter: { ...meta.twitter, images },
  }
}
