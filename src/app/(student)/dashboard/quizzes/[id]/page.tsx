import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload, type Payload } from 'payload'
import { Trophy } from 'lucide-react'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { scoreQuiz } from '@/lib/chess/quiz-scoring'
import type { User } from '@/payload-types'
import { QuizForm } from '../quiz-form'
import { PortalPageHeader } from '@/components/portal/portal-ui'
import { Button } from '@/components/ui/button'

async function getScore(payload: Payload, user: User, id: string) {
  const { docs } = await payload.find({
    collection: 'quiz-attempts',
    where: { quiz: { equals: id }, student: { equals: user.id } },
    select: { correct: true, total: true, feedback: true },
    user,
    overrideAccess: false,
    depth: 0,
    limit: 1,
  })
  return docs[0] ? { correct: docs[0].correct, total: docs[0].total, feedback: docs[0].feedback } : undefined
}

async function submitQuiz(id: string, version: string, _state: unknown, form: FormData) {
  'use server'

  const user = await requirePortalUser('student', `/dashboard/quizzes/${id}`)
  const payload = await getPayload({ config })
  const context = { gradeAcademyQuiz: true }
  const quiz = await payload.findByID({
    collection: 'quizzes',
    id,
    user,
    overrideAccess: false,
    context,
    disableErrors: true,
    depth: 0,
  })
  if (!quiz?.published) return { error: 'This quiz is no longer available.' }
  const existing = await getScore(payload, user, id)
  if (existing) return { score: existing }
  if (quiz.updatedAt !== version)
    return { error: 'This quiz changed. Reload the page before submitting.' }
  const score = scoreQuiz(quiz.questions, form)
  if (!score) return { error: 'Select one answer for every question.' }

  try {
    await payload.create({
      collection: 'quiz-attempts',
      user,
      overrideAccess: false,
      context,
      depth: 0,
      data: { quiz: id, student: user.id, ...score },
    })
    return { score }
  } catch (error) {
    const recorded = await getScore(payload, user, id)
    if (recorded) return { score: recorded }
    console.error('Could not save quiz attempt', error)
    return { error: 'Could not save your answers. Please try again.' }
  }
}

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requirePortalUser('student', `/dashboard/quizzes/${id}`)
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound()

  const payload = await getPayload({ config })
  const quiz = await payload.findByID({
    collection: 'quizzes',
    id,
    user,
    overrideAccess: false,
    disableErrors: true,
    depth: 0,
  })
  if (!quiz?.published) notFound()

  const score = await getScore(payload, user, id)
  const questions = quiz.questions.map((question) => ({
    id: question.id ?? '',
    prompt: question.prompt,
    options: [
      { key: 'A', label: question.optionA },
      { key: 'B', label: question.optionB },
      { key: 'C', label: question.optionC },
      { key: 'D', label: question.optionD },
    ],
  }))

  const pct = score && score.total ? Math.round((100 * score.correct) / score.total) : 0

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PortalPageHeader
        title={quiz.title}
        backHref="/dashboard/quizzes"
        backLabel="Back to Academy quizzes"
        description={`${questions.length} ${questions.length === 1 ? 'question' : 'questions'}`}
      />
      {score ? (
        <section className="space-y-4 rounded-2xl border border-emerald-500/30 bg-card p-6 text-center shadow-xs">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
            <Trophy aria-hidden="true" className="size-7" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-3xl font-extrabold tabular-nums text-foreground">
              {pct}%
            </p>
            <p className="text-sm font-medium text-muted-foreground">
              You scored {score.correct} out of {score.total}.
            </p>
          </div>
          {score.feedback && (
            <div className="rounded-xl bg-muted p-4 text-left">
              <h2 className="font-semibold">Coach feedback</h2>
              <p className="mt-2 whitespace-pre-wrap break-words">{score.feedback}</p>
            </div>
          )}
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/dashboard/quizzes">Return to all quizzes</Link>
          </Button>
        </section>
      ) : (
        <QuizForm questions={questions} submit={submitQuiz.bind(null, id, quiz.updatedAt)} />
      )}
    </div>
  )
}
