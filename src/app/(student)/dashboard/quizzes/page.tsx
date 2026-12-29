import Link from 'next/link'
import { getPayload } from 'payload'
import { ArrowRight, CheckCircle2, ClipboardList } from 'lucide-react'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PortalEmptyState, PortalPageHeader } from '@/components/portal/portal-ui'

export const metadata = { title: 'Academy Quizzes' }

export default async function QuizzesPage() {
  const user = await requirePortalUser('student', '/dashboard/quizzes')
  const payload = await getPayload({ config })
  const [{ docs: quizzes }, { docs: scores }] = await Promise.all([
    payload.find({
      collection: 'quizzes',
      where: { published: { equals: true } },
      select: { title: true, questions: true },
      user,
      overrideAccess: false,
      disableErrors: true,
      depth: 0,
      pagination: false,
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'quiz-attempts',
      where: { student: { equals: user.id } },
      select: { quiz: true, correct: true, total: true, feedback: true },
      user,
      overrideAccess: false,
      depth: 0,
      pagination: false,
    }),
  ])

  const scoreByQuiz = new Map(scores.map((score) => [score.quiz, score]))
  const pending = quizzes.filter((q) => !scoreByQuiz.has(q.id))
  const completed = quizzes.filter((q) => scoreByQuiz.has(q.id))

  const avgPct = completed.length
    ? Math.round(
        completed.reduce((acc, q) => {
          const s = scoreByQuiz.get(q.id)
          return acc + (s && s.total ? (100 * s.correct) / s.total : 0)
        }, 0) / completed.length,
      )
    : null

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Academy quizzes"
        description="Test your tactical calculation, endgame knowledge, and opening concepts."
      />

      {quizzes.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
            <p className="text-xs font-medium text-muted-foreground">Pending</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
              {pending.length}
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
            <p className="text-xs font-medium text-muted-foreground">Completed</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
              {completed.length}
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
            <p className="text-xs font-medium text-muted-foreground">Average Score</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-primary">
              {avgPct === null ? '—' : `${avgPct}%`}
            </p>
          </div>
        </div>
      )}

      {!quizzes.length ? (
        <PortalEmptyState
          icon={ClipboardList}
          title="No quizzes published yet"
          description="There are no published quizzes for your batches yet. Check back soon or practice daily tactics."
          action={
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/puzzles">Solve Daily Puzzle</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Ready to take ({pending.length})
              </h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {pending.map((quiz) => {
                  const qCount = quiz.questions?.length ?? 0
                  return (
                    <li key={quiz.id}>
                      <Link
                        href={`/dashboard/quizzes/${quiz.id}`}
                        className="group flex flex-wrap items-center sm:flex-nowrap justify-between gap-4 rounded-2xl border border-primary/30 bg-card p-5 shadow-xs transition-all hover:border-primary hover:bg-primary/5"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge className="bg-primary/15 text-[10px] font-semibold text-primary hover:bg-primary/15">
                              To complete
                            </Badge>
                            {qCount > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {qCount} {qCount === 1 ? 'question' : 'questions'}
                              </span>
                            )}
                          </div>
                          <h3 className="break-words text-base font-bold text-foreground group-hover:text-primary">
                            {quiz.title}
                          </h3>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                          Start quiz
                          <ArrowRight aria-hidden="true" className="size-3.5" />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {completed.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Completed ({completed.length})
              </h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {completed.map((quiz) => {
                  const score = scoreByQuiz.get(quiz.id)!
                  const pct = score.total ? Math.round((100 * score.correct) / score.total) : 0
                  return (
                    <li key={quiz.id}>
                      <Link
                        href={`/dashboard/quizzes/${quiz.id}`}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-card p-5 shadow-xs transition-colors hover:border-primary/40"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 aria-hidden="true" className="size-3.5" />
                              Completed
                            </div>
                            <h3 className="break-words text-base font-bold text-foreground">
                              {quiz.title}
                            </h3>
                          </div>
                          <Badge
                            variant="outline"
                            className="shrink-0 font-mono text-xs font-bold tabular-nums"
                          >
                            {score.correct}/{score.total} ({pct}%)
                          </Badge>
                        </div>
                        {score.feedback && <span className="text-sm font-semibold">Read coach feedback →</span>}
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
