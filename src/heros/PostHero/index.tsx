import { formatDateTime } from 'src/utilities/formatDateTime'
import React from 'react'
import Link from 'next/link'
import { ArrowLeft, Calendar, User } from 'lucide-react'

import type { Post } from '@/payload-types'

import { Media } from '@/components/Media'
import { Badge } from '@/components/ui/badge'
import { formatAuthors } from '@/utilities/formatAuthors'

export const PostHero: React.FC<{
  post: Post
}> = ({ post }) => {
  const { categories, heroImage, populatedAuthors, publishedAt, title } = post

  const hasAuthors =
    populatedAuthors && populatedAuthors.length > 0 && formatAuthors(populatedAuthors) !== ''

  return (
    <header className="relative pt-6 pb-8">
      <div className="container max-w-4xl mx-auto px-4 space-y-6">
        {/* Back link */}
        <div>
          <Link
            href="/posts"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Articles
          </Link>
        </div>

        {/* Category Pills */}
        {categories && categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((category, index) => {
              if (typeof category === 'object' && category !== null) {
                const categoryTitle = category.title || 'Article'
                return (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="bg-primary/10 text-primary border border-primary/20 text-xs font-semibold px-3 py-0.5 rounded-full"
                  >
                    {categoryTitle}
                  </Badge>
                )
              }
              return null
            })}
          </div>
        )}

        {/* Title */}
        <h1 className="text-3xl md:text-5xl font-heading font-extrabold tracking-tight text-foreground leading-tight">
          {title}
        </h1>

        {/* Meta Bar */}
        {(hasAuthors || publishedAt) && (
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-muted-foreground pt-1">
            {hasAuthors && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/60 border border-border/70">
                <User className="w-3.5 h-3.5 text-primary" />
                <span className="font-medium text-foreground">{formatAuthors(populatedAuthors)}</span>
              </div>
            )}
            {publishedAt && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/60 border border-border/70">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                <time dateTime={publishedAt}>{formatDateTime(publishedAt)}</time>
              </div>
            )}
          </div>
        )}

        {/* Hero Image */}
        {heroImage && typeof heroImage !== 'string' && (
          <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-border/80 bg-muted shadow-xl mt-4">
            <Media
              fill
              priority
              imgClassName="object-cover"
              size="(max-width: 1024px) 100vw, 896px"
              resource={heroImage}
            />
          </div>
        )}
      </div>
    </header>
  )
}
