import { getPayload } from 'payload'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { QuizReviewForm } from './quiz-review-form'

const card = 'min-w-0 rounded-2xl border bg-card p-5 shadow-xs'
const rel = (value: string | { id: string }) => (typeof value === 'string' ? value : value.id)

export async function QuizDesk({ portal, id }: { portal: 'admin' | 'coach'; id?: string }) {
  const user = await requirePortalUser(portal)
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false, depth: 0, pagination: false } as const
  const path = portal === 'admin' ? '/management/quizzes' : '/coach/quizzes'
  const batches = await db.find({
    ...access,
    collection: 'batches',
    where: { isActive: { equals: true } },
    select: { name: true },
  })
  const names = new Map(batches.docs.map((b) => [b.id, b.name]))
  const quizzes = await db.find({
    ...access,
    collection: 'quizzes',
    where: { batch: { in: [...names.keys()] } },
    sort: '-createdAt',
  })
  const quiz = quizzes.docs.find((q) => q.id === id)
  if (id && !quiz) notFound()
  const attempts = quiz?.published
    ? (
        await db.find({
          ...access,
          collection: 'quiz-attempts',
          where: { quiz: { equals: quiz.id } },
          sort: '-createdAt',
        })
      ).docs
    : []
  // Private users are looked up only by the student IDs from the authorized attempts.
  const people = attempts.length
    ? (
        await db.find({
          collection: 'users',
          where: { id: { in: attempts.map((t) => rel(t.student)) } },
          select: { name: true },
          depth: 0,
          pagination: false,
          overrideAccess: true,
        })
      ).docs
    : []
  const students = new Map(people.map((p) => [p.id, p.name]))
  return (
    <div className="mx-auto max-w-4xl space-y-5 py-4 text-foreground">
      {quiz ? (
        <>
          <a className="font-medium underline" href={path}>
            All quizzes
          </a>
          <header>
            <h1 className="break-words text-3xl font-bold">{quiz.title}</h1>
            <p className="mt-2 text-muted-foreground">
              {names.get(rel(quiz.batch))} · {quiz.questions.length}{' '}
              {quiz.questions.length === 1 ? 'question' : 'questions'}
            </p>
          </header>
          {!quiz.published ? (
            <section className={card}>
              <h2 className="text-xl font-semibold">Review before assigning</h2>
              <ol className="my-4 list-decimal space-y-2 pl-5">
                {quiz.questions.map((q) => (
                  <li key={q.id} className="break-words">
                    {q.prompt}
                  </li>
                ))}
              </ol>
              <p className="text-sm text-muted-foreground">
                Students in this batch will see the quiz immediately. Each student can submit once.
              </p>
              <QuizReviewForm assign id={quiz.id} version={quiz.updatedAt} />
            </section>
          ) : (
            <>
              <section className={card}>
                <h2 className="text-xl font-semibold">Assigned to batch</h2>
                <p className="mt-1 text-muted-foreground">
                  {attempts.length
                    ? 'Review scores and leave individual feedback.'
                    : 'No submissions yet. Refresh after a student submits.'}
                </p>
              </section>
              {attempts.map((t) => (
                <article key={t.id} className={card}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold">
                      {students.get(rel(t.student)) || 'Student'}
                    </h2>
                    <strong className="rounded-xl bg-muted px-4 py-2">
                      {t.correct} out of {t.total} · {Math.round((100 * t.correct) / t.total)}%
                    </strong>
                  </div>
                  <QuizReviewForm id={t.id} version={t.updatedAt} feedback={t.feedback} />
                </article>
              ))}
            </>
          )}
        </>
      ) : (
        <>
          <header>
            <h1 className="text-3xl font-bold">Batch quizzes</h1>
            <p className="mt-2 text-muted-foreground">
              Assign a prepared quiz, check scores and share individual feedback.
            </p>
          </header>
          {portal === 'admin' && (
            <a className="block font-medium underline" href="/admin/collections/quizzes/create">
              Create a quiz in CMS
            </a>
          )}
          {[false, true].map((published) => {
            const list = quizzes.docs.filter((q) => Boolean(q.published) === published)
            return (
              <section className={card} key={String(published)}>
                <h2 className="mb-3 text-lg font-semibold">
                  {published ? 'Assigned quizzes' : 'Ready to assign'}
                </h2>
                {!list.length && (
                  <p className="text-muted-foreground">
                    {published ? 'No quizzes assigned yet.' : 'No drafts for your active batches.'}
                  </p>
                )}
                {list.map((q) => (
                  <a
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-t py-4 hover:underline"
                    href={path + '?id=' + q.id}
                  >
                    <div className="min-w-0 break-words">
                      <strong>{q.title}</strong>
                      <p className="text-sm text-muted-foreground">{names.get(rel(q.batch))}</p>
                    </div>
                    <span className="text-sm font-semibold">
                      {published ? 'View results' : 'Review quiz'} →
                    </span>
                  </a>
                ))}
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}
