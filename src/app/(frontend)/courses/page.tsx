import { getPayload } from 'payload'
import configPromise from '@payload-config'
import Link from 'next/link'
import Image from 'next/image'
import { Clock, BookOpen, Crown } from 'lucide-react'
import type { Metadata } from 'next'
import { academyConfig } from '@/config/academy.config'

export const revalidate = 600

export const metadata: Metadata = {
  title: `Structured Chess Courses & Learning Paths | ${academyConfig.name}`,
  description:
    `Master chess from beginner to tournament mastery. Learn openings, tactics, middlegame strategy, and endgames with ${academyConfig.name}.`,
}

const levelStyles: Record<string, { label: string; className: string }> = {
  beginner: {
    label: 'Beginner',
    className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  },
  intermediate: {
    label: 'Intermediate',
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  },
  advanced: {
    label: 'Advanced',
    className: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  },
}

export default async function CoursesPage() {
  const payload = await getPayload({ config: configPromise })
  const { docs: courses } = await payload.find({
    collection: 'courses',
    pagination: false,
    overrideAccess: false,
    where: { isPublished: { equals: true } },
    sort: 'order',
    depth: 1,
    select: {
      id: true,
      title: true,
      slug: true,
      level: true,
      isPremium: true,
      thumbnail: true,
      modules: true,
      estimatedHours: true,
    },
  })

  return (
    <main className="min-h-screen bg-background pt-20 pb-16">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Chess <span className="text-primary">Courses</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Structured learning paths from {academyConfig.name} — from beginner basics to advanced tournament strategy.
          </p>
        </div>

        {courses.length === 0 ? (
          <div className="text-center py-24 bg-card border border-dashed border-border rounded-2xl">
            <BookOpen className="w-16 h-16 text-muted-foreground/40 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Courses Coming Soon</h2>
            <p className="text-muted-foreground">Our structured course library is being prepared. Check back soon!</p>
            <Link
              href="/video-classes"
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
            >
              Browse Video Classes Instead
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {courses.map((course: any) => {
              const level = levelStyles[course.level] || levelStyles.beginner
              const moduleCount = course.modules?.length || 0
              const lessonCount =
                course.modules?.reduce((acc: number, m: any) => acc + (m.lessons?.length || 0), 0) || 0

              return (
                <Link
                  key={course.id}
                  href={`/courses/${course.slug}`}
                  className="group flex flex-col bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 hover:shadow-xl transition-all duration-300"
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-video bg-muted overflow-hidden">
                    {course.thumbnail?.url ? (
                      <Image
                        src={course.thumbnail.url}
                        alt={course.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                        <span className="text-6xl opacity-40">♟️</span>
                      </div>
                    )}
                    {course.isPremium && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 bg-primary text-primary-foreground text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
                        <Crown className="w-3 h-3" /> Premium
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex flex-col flex-1 p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${level.className}`}>
                        {level.label}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors mb-2 line-clamp-2">
                      {course.title}
                    </h3>

                    {/* Stats */}
                    <div className="flex items-center gap-4 mt-auto pt-4 text-sm text-muted-foreground border-t border-border">
                      {course.estimatedHours && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {course.estimatedHours}h
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" />
                        {moduleCount} {moduleCount === 1 ? 'module' : 'modules'}
                      </span>
                      <span className="flex items-center gap-1">{lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}</span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
