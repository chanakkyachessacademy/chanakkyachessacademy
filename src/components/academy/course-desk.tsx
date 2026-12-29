import { getPayload } from 'payload'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { PublishCourse } from './publish-course'

export async function CourseDesk({ portal }: { portal: 'admin' | 'coach' }) {
  const user = await requirePortalUser(portal)
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false, pagination: false, depth: 0 } as const
  const [videos, courses, entries] = await Promise.all([
    db.find({
      ...access,
      collection: 'video-classes',
      where: { isPublished: { equals: true } },
      sort: '-createdAt',
      select: { title: true, difficulty: true, isPremium: true },
    }),
    db.find({
      ...access,
      collection: 'courses',
      where: { isPublished: { equals: true } },
      sort: '-createdAt',
      select: { title: true, slug: true, level: true, isPremium: true },
    }),
    db.find({ ...access, collection: 'course-enrolments', select: { course: true } }),
  ])
  const counts = new Map<string, number>()
  for (const { course } of entries.docs) {
    const id = typeof course === 'string' ? course : course.id
    counts.set(id, (counts.get(id) || 0) + 1)
  }
  return (
    <div className="mx-auto max-w-6xl space-y-6 py-4 text-foreground">
      <header>
        <h1 className="text-3xl font-bold">Courses</h1>
        <p className="mt-2 text-muted-foreground">
          Build a course from published video lessons. Students can enrol as soon as you publish.
        </p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-5">
          <h2 className="text-xl font-semibold">New course</h2>
          {videos.docs.length > 0 && <PublishCourse lessons={videos.docs} />}
          {portal === 'admin' ? (
            <a
              className="block text-sm font-semibold underline"
              href="/admin/collections/video-classes/create"
            >
              Add a video lesson in CMS
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">
              Need a new video? Ask your academy admin to publish the lesson first.
            </p>
          )}
        </section>
        <section className="min-w-0 rounded-2xl border bg-card p-5">
          <h2 className="text-xl font-semibold">Published courses</h2>
          <p className="my-2 text-sm text-muted-foreground">
            {portal === 'coach'
              ? 'Enrolment counts include only your assigned students.'
              : 'Enrolments across the academy.'}
          </p>
          {!courses.docs.length && <p className="py-4">Your first course will appear here.</p>}
          {courses.docs.map((c) => (
            <a
              key={c.id}
              href={'/courses/' + c.slug}
              className="block border-t py-4 hover:underline"
            >
              <strong className="break-words">{c.title}</strong>
              <span className="mt-1 block text-sm text-muted-foreground">
                <span className="capitalize">{c.level}</span> · {c.isPremium ? 'Premium' : 'Free'} ·{' '}
                {counts.get(c.id) || 0} enrolled
              </span>
            </a>
          ))}
        </section>
      </div>
    </div>
  )
}
