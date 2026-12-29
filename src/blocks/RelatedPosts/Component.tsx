import clsx from 'clsx'
import React from 'react'
import RichText from '@/components/RichText'

import type { Post } from '@/payload-types'

import { Card } from '../../components/Card'
import { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'

export type RelatedPostsProps = {
  className?: string
  docs?: Post[]
  introContent?: DefaultTypedEditorState
}

export const RelatedPosts: React.FC<RelatedPostsProps> = (props) => {
  const { className, docs, introContent } = props

  return (
    <section className={clsx('space-y-6', className)}>
      {introContent ? (
        <RichText data={introContent} enableGutter={false} />
      ) : (
        <div className="flex items-center justify-between border-b border-border/70 pb-3">
          <h2 className="text-xl md:text-2xl font-heading font-bold text-foreground">
            Related Articles
          </h2>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {docs?.map((doc, index) => {
          if (typeof doc === 'string') return null

          return <Card key={doc.slug || index} className="h-full" doc={doc} relationTo="posts" showCategories />
        })}
      </div>
    </section>
  )
}
