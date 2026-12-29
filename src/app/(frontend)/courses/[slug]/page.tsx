import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Clock, BookOpen, Crown, ChevronLeft, PlayCircle, CheckCircle2 } from 'lucide-react'
import RichText from '@/components/RichText'

import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { getVideoAccess } from '@/lib/video-access'
import { Enrol } from './enrol'

export const dynamic = 'force-dynamic'

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const courses = await payload.find({
    collection: 'courses',
    limit: 100,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
    where: {
      isPublished: {
        equals: true,
      },
    },
  })

  return courses.docs.map(({ slug }) => ({ slug }))
}

interface Props {
  params: Promise<{ slug: string }>
}

const levelStyles: Record<string, { label: string; className: string }> = {
  beginner: { label: 'Beginner', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  intermediate: { label: 'Intermediate', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  advanced: { label: 'Advanced', className: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' },
}

export default async function CourseDetailPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config: configPromise })

  const { docs } = await payload.find({
    collection: 'courses',
    where: { slug: { equals: slug }, isPublished: { equals: true } },
    overrideAccess: false,
    depth: 2,
    limit: 1,
  })

  const course = docs[0] as any
  if (!course) {
    notFound()
  }

  const level = levelStyles[course.level] || levelStyles.beginner
  const modules = course.modules || []
  const user = await getCurrentUser()
  const student = getPortal(user) === 'student'
  const first = docs[0].modules?.flatMap(m => m.lessons || []).find(l => typeof l === 'object' && l?.isPublished)
  const lesson = first && typeof first !== 'string' ? first : null
  const denied = getVideoAccess({ isPremium: docs[0].isPremium, difficulty: docs[0].level }, user)
    || (lesson && getVideoAccess(lesson, user))
  const enrolled = user && student && (await payload.count({
    collection: 'course-enrolments', user, overrideAccess: false,
    where: { student: { equals: user.id }, course: { equals: docs[0].id } },
  })).totalDocs > 0
  const primary = 'w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-primary-foreground font-semibold hover:bg-primary/90 shadow-md transition-all'
  const totalLessons = modules.reduce((acc: number, m: any) => acc + (m.lessons?.length || 0), 0)

  return (
    <main className="min-h-screen bg-background pt-20 pb-20">
      <div className="container mx-auto px-4 max-w-5xl">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Courses
        </Link>

        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start mb-12">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${level.className}`}>
                {level.label}
              </span>
              {course.isPremium && (
                <span className="flex items-center gap-1 bg-primary text-primary-foreground text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
                  <Crown className="w-3 h-3" /> Premium
                </span>
              )}
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold text-foreground tracking-tight">
              {course.title}
            </h1>

            <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground pt-2">
              {course.estimatedHours && (
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-primary" />
                  {course.estimatedHours} Hours of Training
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-primary" />
                {modules.length} {modules.length === 1 ? 'module' : 'modules'} · {totalLessons} {totalLessons === 1 ? 'lesson' : 'lessons'}
              </span>
            </div>
            {course.description && (
              <RichText data={course.description} enableGutter={false} className="text-muted-foreground" />
            )}
          </div>

          {/* Course Thumbnail / Card */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-lg">
            <div className="relative aspect-video bg-muted overflow-hidden">
              {course.thumbnail?.url ? (
                <Image
                  src={course.thumbnail.url}
                  alt={course.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 384px"
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                  <span className="text-6xl opacity-30">♟️</span>
                </div>
              )}
            </div>
            <div className="p-6">
              {enrolled && <p className="mb-3 text-center font-medium">Enrolled</p>}
              {!lesson ? <p>Lessons coming soon</p> : !user ? (
                <Link className={primary} href={'/login?redirect=' + encodeURIComponent('/courses/' + slug)}>Sign in to enrol</Link>
              ) : student && denied ? (
                <Link className={primary} href="/plans">Check membership plans</Link>
              ) : student && !enrolled ? (
                <Enrol course={course.id} className={primary} />
              ) : (
                <Link className={primary} href={'/video-classes/' + lesson.id}>
                  <PlayCircle className="w-5 h-5" /> Open first lesson
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Modules & Curriculum Breakdown */}
        <section className="space-y-6">
          <div className="border-b border-border pb-4">
            <h2 className="text-2xl font-bold text-foreground">Course Curriculum</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Choose a lesson below. Premium lessons require an active plan at the appropriate level.
            </p>
          </div>

          {modules.length === 0 ? (
            <p className="text-muted-foreground py-8">Lessons are currently being compiled for this course.</p>
          ) : (
            <div className="space-y-4">
              {modules.map((mod: any, modIdx: number) => (
                <div key={modIdx} className="bg-card border border-border rounded-xl p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-lg text-foreground">
                      Module {modIdx + 1}: {mod.moduleTitle}
                    </h3>
                    <span className="text-xs text-muted-foreground font-medium">
                      {mod.lessons?.length || 0} {mod.lessons?.length === 1 ? 'lesson' : 'lessons'}
                    </span>
                  </div>

                  {mod.moduleDescription && (
                    <p className="text-sm text-muted-foreground mb-4">{mod.moduleDescription}</p>
                  )}

                  <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-background/50">
                    {(mod.lessons || []).map((lesson: any, lessonIdx: number) => {
                      const isLessonObj = typeof lesson === 'object' && lesson !== null
                      const lessonId = isLessonObj ? lesson.id : lesson
                      const lessonTitle = isLessonObj ? lesson.title : `Lesson ${lessonIdx + 1}`
                      const duration = isLessonObj ? lesson.duration : null

                      return (
                        <Link
                          key={lessonIdx}
                          href={`/video-classes/${lessonId}`}
                          className="flex items-center justify-between p-3.5 hover:bg-muted/40 transition-colors group"
                        >
                          <div className="flex items-center gap-3">
                            <PlayCircle className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                              {lessonIdx + 1}. {lessonTitle}
                            </span>
                          </div>
                          {duration && (
                            <span className="text-xs text-muted-foreground">{duration}m</span>
                          )}
                        </Link>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
