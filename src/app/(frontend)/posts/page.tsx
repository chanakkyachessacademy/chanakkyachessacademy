import type { Metadata } from 'next/types'

import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import PageClient from './page.client'
import { academyConfig } from '@/config/academy.config'
import { PostsView } from './posts-view'

export const dynamic = 'force-static'
export const revalidate = 600

export default async function Page() {
  const payload = await getPayload({ config: configPromise })

  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    limit: 12,
    sort: '-publishedAt',
    overrideAccess: false,
    select: {
      title: true,
      slug: true,
      categories: true,
      meta: true,
      heroImage: true,
      publishedAt: true,
    },
  })

  return (
    <>
      <PageClient />
      <PostsView posts={posts} />
    </>
  )
}

export function generateMetadata(): Metadata {
  return {
    alternates: { canonical: '/posts' },
    title: 'Articles & Chess Insights',
    description: `Latest chess strategy articles, tournament reports, and master tutorials from ${academyConfig.name}.`,
  }
}
