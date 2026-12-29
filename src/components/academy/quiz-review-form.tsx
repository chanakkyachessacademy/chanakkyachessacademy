'use client'

import { useActionState, useState } from 'react'
import { reviewQuiz } from './quiz-review-action'

export function QuizReviewForm({
  id,
  version,
  assign = false,
  feedback,
}: {
  id: string
  version: string
  assign?: boolean
  feedback?: string | null
}) {
  const [text, setText] = useState(feedback || '')
  const [result, submit, pending] = useActionState(reviewQuiz, '')
  return (
    <form action={submit} className="mt-4 space-y-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="operation" value={assign ? 'assign' : 'feedback'} />
      {!assign && (
        <label className="block font-medium">
          Coach feedback
          <textarea
            className="mt-2 block w-full rounded-xl border bg-background p-3 font-normal"
            rows={3}
            name="feedback"
            required
            maxLength={600}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Give this student one practical next step."
          />
        </label>
      )}
      <button
        disabled={pending}
        className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground"
      >
        {pending
          ? 'Saving…'
          : assign
            ? 'Assign to batch'
            : feedback
              ? 'Update feedback'
              : 'Save feedback'}
      </button>
      {result && (result !== 'Feedback saved.' || text.trim() === feedback) && <p role="status">{result}</p>}
    </form>
  )
}
