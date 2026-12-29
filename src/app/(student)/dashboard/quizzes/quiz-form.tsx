'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { CheckCircle2, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/utilities/ui'

type QuizResult = { error?: string; score?: { correct: number; total: number } }

export function QuizForm({
  questions,
  submit,
}: {
  questions: { id: string; prompt: string; options: { key: string; label: string }[] }[]
  submit: (state: QuizResult, form: FormData) => Promise<QuizResult>
}) {
  const [state, action, pending] = useActionState(submit, {})
  const [answers, setAnswers] = useState<Record<string, string>>({})

  const [missing, setMissing] = useState('')

  if (state.score) {
    const pct = state.score.total ? Math.round((100 * state.score.correct) / state.score.total) : 0
    return (
      <section
        role="status"
        className="space-y-4 rounded-2xl border border-emerald-500/30 bg-card p-6 text-center shadow-xs"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
          <Trophy aria-hidden="true" className="size-7" />
        </div>
        <div className="space-y-1">
          <p className="font-mono text-3xl font-extrabold tabular-nums text-foreground">{pct}%</p>
          <p className="text-sm font-semibold text-foreground">
            You scored {state.score.correct} out of {state.score.total}.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">Reopen this quiz later to check for coach feedback.</p>
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/dashboard/quizzes">Back to Academy quizzes</Link>
        </Button>
      </section>
    )
  }

  const answeredCount = Object.keys(answers).length
  const totalCount = questions.length
  const progressPct = totalCount ? Math.round((100 * answeredCount) / totalCount) : 0

  return (
    <form action={action} className="space-y-5" noValidate onSubmit={event => {
      const index = questions.findIndex(q => !answers[q.id])
      if (index < 0) return
      event.preventDefault()
      setMissing(questions[index].id)
      const group = event.currentTarget.querySelectorAll('fieldset')[index]
      group.querySelector('input')?.focus({preventScroll:true})
      group.scrollIntoView({block:'center'})
    }}>
      <p className="text-sm text-muted-foreground">You can change your answers before submitting. Only one submission is allowed.</p>
      <div className="sticky top-16 z-20 rounded-2xl border border-border/80 bg-card/95 p-4 backdrop-blur-md shadow-xs">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-muted-foreground">Quiz progress</span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {answeredCount} / {totalCount} answered
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {questions.map((question, index) => {
        const chosen = answers[question.id]
        return (
          <fieldset
            key={question.id}
            className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
          >
            <legend className="sr-only">
              {index + 1}. {question.prompt}
            </legend>
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 break-words text-base font-semibold text-foreground">
                <span className="mr-2 font-mono text-xs text-primary">Q{index + 1}.</span>
                {question.prompt}
              </p>
              {chosen && (
                <CheckCircle2 aria-hidden="true" className="mt-1 size-4 shrink-0 text-emerald-500" />
              )}
            </div>
            {missing === question.id && !chosen && (
              <p role="alert" className="text-sm font-semibold text-destructive">Choose an answer before submitting.</p>
            )}
            <div className="grid grid-cols-1 gap-2">
              {question.options.map((option) => {
                const isSelected = chosen === option.key
                return (
                  <label
                    key={option.key}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-all has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                      isSelected
                        ? 'border-primary bg-primary/10 font-medium text-foreground'
                        : 'border-border/70 bg-background/60 text-foreground hover:border-border hover:bg-muted/40',
                    )}
                  >
                    <input
                      type="radio"
                      required
                      name={`answer-${question.id}`}
                      value={option.key}
                      checked={isSelected}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [question.id]: option.key }))
                      }
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {option.key}
                    </span>
                    <span className="min-w-0 flex-1 break-words">{option.label}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )
      })}

      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4">
        <p className="text-xs text-muted-foreground">
          {answeredCount < totalCount
            ? `${totalCount - answeredCount} question${totalCount - answeredCount === 1 ? '' : 's'} remaining`
            : 'All questions answered — ready to submit.'}
        </p>
        <Button type="submit" disabled={pending} className="rounded-xl px-6 font-semibold">
          {pending ? 'Submitting…' : 'Submit quiz'}
        </Button>
      </div>
    </form>
  )
}
