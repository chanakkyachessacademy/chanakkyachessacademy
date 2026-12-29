'use client'
import { cn } from '@/utilities/ui'
import Link from 'next/link'
import React from 'react'
import { ArrowRight, BookOpen, Calendar } from 'lucide-react'

import type { Post } from '@/payload-types'

import { Media } from '@/components/Media'
import { Badge } from '@/components/ui/badge'

export type CardPostData = Pick<Post, 'slug' | 'categories' | 'meta' | 'title'> &
  Partial<Pick<Post, 'heroImage' | 'publishedAt'>>

export const Card: React.FC<{
  alignItems?: 'center'
  className?: string
  doc?: CardPostData
  relationTo?: 'posts'
  showCategories?: boolean
  title?: string
}> = (props) => {
  const { className, doc, relationTo = 'posts', showCategories, title: titleFromProps } = props

  const { slug, categories, meta, title, heroImage, publishedAt } = doc || {}
  const { description, image: metaImage } = meta || {}

  const displayImage =
    metaImage && typeof metaImage !== 'string'
      ? metaImage
      : heroImage && typeof heroImage !== 'string'
        ? heroImage
        : null

  const hasCategories = categories && Array.isArray(categories) && categories.length > 0
  const titleToUse = titleFromProps || title
  const sanitizedDescription = description?.replace(/\s/g, ' ')
  const href = `/${relationTo}/${slug}`

  const formattedDate = publishedAt
    ? new Date(publishedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <Link
      href={href}
      className={cn(
        'group flex flex-col bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300',
        className,
      )}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video w-full bg-muted overflow-hidden">
        {displayImage ? (
          <Media
            fill
            resource={displayImage}
            size="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            imgClassName="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-primary/15 via-muted to-background">
            <div
              className="absolute inset-0 opacity-[0.06] pointer-events-none text-foreground"
              style={{
                backgroundImage:
                  'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
            <div className="relative z-10 w-12 h-12 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
              <BookOpen className="w-6 h-6" />
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-5">
        {showCategories && hasCategories && (
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            {categories?.map((category, index) => {
              if (typeof category === 'object' && category !== null) {
                const categoryTitle = category.title || 'Article'
                return (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-primary/10 text-primary border border-primary/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    {categoryTitle}
                  </Badge>
                )
              }
              return null
            })}
          </div>
        )}

        {titleToUse && (
          <h3 className="font-heading font-bold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
            {titleToUse}
          </h3>
        )}

        {sanitizedDescription && (
          <p className="mt-2.5 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {sanitizedDescription}
          </p>
        )}

        {/* Footer */}
        <div className="mt-auto pt-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
          {formattedDate ? (
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary/80" />
              {formattedDate}
            </span>
          ) : (
            <span className="font-medium text-muted-foreground/80">Chess Insight</span>
          )}

          <span className="inline-flex items-center gap-1 font-semibold text-foreground group-hover:text-primary transition-colors">
            Read Article
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  )
}
