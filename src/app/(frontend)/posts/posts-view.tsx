import React from 'react'
import Link from 'next/link'
import { BookOpen, Search, Sparkles, ArrowRight } from 'lucide-react'
import { CollectionArchive } from '@/components/CollectionArchive'
import { PageRange } from '@/components/PageRange'
import { Pagination } from '@/components/Pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CardPostData } from '@/components/Card'
import { academyConfig } from '@/config/academy.config'

interface PostsViewProps {
  posts: {
    docs: CardPostData[]
    page?: number
    totalDocs: number
    totalPages: number
  }
}

export function PostsView({ posts }: PostsViewProps) {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-20 relative overflow-hidden">
      {/* Subtle Ambient Brand Glow & Chessboard Watermark */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[640px] h-[340px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div
        className="absolute inset-x-0 top-0 h-[420px] opacity-[0.03] dark:opacity-[0.05] pointer-events-none text-foreground"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="relative z-10 space-y-12">
        {/* Hero Header */}
        <section className="container max-w-6xl mx-auto px-4">
          <div className="flex flex-col items-center text-center space-y-4 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Academy Journal &amp; Insights</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-heading font-extrabold tracking-tight text-foreground">
              Articles &amp; <span className="text-gradient-brand">Chess Insights</span>
            </h1>

            <p className="text-muted-foreground text-sm sm:text-base md:text-lg leading-relaxed">
              Opening theory, endgame technique, tournament recaps, and coaching perspectives from{' '}
              <span className="font-semibold text-foreground">{academyConfig.name}</span>.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5">
                <Link href="/search">
                  <Search className="w-3.5 h-3.5 text-primary" />
                  Search Archive
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5">
                <Link href="/puzzles">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Daily Tactics
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Results Meta Bar */}
        <section className="container max-w-6xl mx-auto px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/70">
            <PageRange
              collection="posts"
              currentPage={posts.page}
              limit={12}
              totalDocs={posts.totalDocs}
            />
            <Badge variant="outline" className="text-xs font-semibold">
              {posts.totalDocs} {posts.totalDocs === 1 ? 'Article' : 'Articles'}
            </Badge>
          </div>
        </section>

        {/* Posts Grid or Empty State */}
        {posts.docs.length === 0 ? (
          <section className="container max-w-4xl mx-auto px-4">
            <div className="text-center py-20 px-6 bg-card/70 border border-dashed border-border rounded-2xl space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <BookOpen className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-heading font-bold">Articles Coming Soon</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Our coaches are preparing new strategy guides and tournament breakdowns. Explore our
                courses or daily tactical puzzles in the meantime.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button asChild className="rounded-full gap-2">
                  <Link href="/courses">
                    Explore Courses
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full">
                  <Link href="/puzzles">Solve Daily Puzzle</Link>
                </Button>
              </div>
            </div>
          </section>
        ) : (
          <CollectionArchive posts={posts.docs} />
        )}

        {/* Pagination */}
        {posts.totalPages > 1 && posts.page && (
          <div className="container max-w-6xl mx-auto px-4">
            <Pagination page={posts.page} totalPages={posts.totalPages} />
          </div>
        )}
      </div>
    </main>
  )
}
