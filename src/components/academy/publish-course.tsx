'use client'

import { useState } from 'react'
import type { VideoClass } from '@/payload-types'
import { publishCourse } from './publish-course-action'

type Lesson = Pick<VideoClass, 'title' | 'difficulty' | 'id' | 'isPremium'>
const field = 'mt-1 block w-full min-w-0 rounded-lg border bg-background px-3 py-2.5 font-normal'
export function PublishCourse({ lessons }: { lessons: Lesson[] }) {
  const [ids, select] = useState(['', ''])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const selected = lessons.filter((l) => ids.includes(l.id))
  return (
    <form
      className="space-y-4 text-sm font-medium"
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        if (busy) return
        setBusy(true)
        setMessage('')
        try {
          const result = await publishCourse('', new FormData(form))
          setMessage(result)
          if (result.startsWith('Published ')) {
            form.reset()
            select(['', ''])
          }
        } catch {
          setMessage('Check the course list before retrying. The connection was interrupted.')
        } finally {
          setBusy(false)
        }
      }}
    >
      <label className="block">
        Course title
        <input
          className={field}
          name="title"
          required
          maxLength={100}
          placeholder="Tactics for beginners"
        />
      </label>
      <label className="block">
        Module title
        <input
          className={field}
          name="module"
          required
          maxLength={100}
          placeholder="Double attacks"
        />
      </label>
      {ids.map((id, i) => (
        <label key={i} className="block">
          {i ? 'Second lesson (optional)' : 'First lesson'}
          <select
            className={field}
            name="lesson"
            required={!i}
            value={id}
            onChange={(e) => {
              select(ids.map((v, k) => (k === i ? e.target.value : v)))
              setMessage('')
            }}
          >
            <option value="">{i ? 'None' : 'Choose a published lesson'}</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id} disabled={ids[1 - i] === l.id}>
                {l.title} · {l.difficulty} · {l.isPremium ? 'Premium' : 'Free'}
              </option>
            ))}
          </select>
        </label>
      ))}
      {!!selected.length && (
        <p className="rounded-lg bg-muted p-3">
          {selected.some((l) => l.isPremium) ? 'Premium course' : 'Free course'} ·{' '}
          {selected.some((l) => l.difficulty === 'advanced')
            ? 'Advanced'
            : selected.some((l) => l.difficulty === 'intermediate')
              ? 'Intermediate'
              : 'Beginner'}
        </p>
      )}
      <button
        disabled={busy}
        className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
      >
        {busy ? 'Publishing…' : 'Publish course'}
      </button>
      {message && (
        <p role="status" className="break-words">
          {message}
        </p>
      )}
    </form>
  )
}
