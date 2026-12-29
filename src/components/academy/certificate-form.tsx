'use client'
import { useActionState, useState } from 'react'
import { issueCertificate } from './certificate-action'

export function CertificateForm({
  students,
  today,
}: {
  students: { id: string; name: string; label: string }[]
  today: string
}) {
  const [message, action, busy] = useActionState(issueCertificate, '')
  const [review, setReview] = useState(false)
  const [values, set] = useState({ student: '', event: '', result: '', eventDate: '' })
  const recipient = students.find((s) => s.id === values.student)?.name || ''
  function bind(key: keyof typeof values) {
    return {
      name: key,
      required: true,
      value: values[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        set({ ...values, [key]: e.target.value }),
    }
  }
  if (message === 'Certificate issued.')
    return (
      <div role="status" className="rounded-xl border p-5">
        <b>{message}</b> {recipient} can now open it under Certificates.{' '}
        <a className="underline" href="/management/certificates">
          Record another result
        </a>
      </div>
    )
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!review) {
          e.preventDefault()
          setReview(true)
        }
      }}
      className="grid gap-4 rounded-xl border p-5"
    >
      <h2 className="text-xl font-semibold">
        {review ? 'Review before issuing' : 'Record a result'}
      </h2>
      <input type="hidden" name="recipient" value={recipient} />
      <div hidden={review}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            Student
            <select
              className="mt-1 block w-full rounded-lg border bg-background p-3"
              {...bind('student')}
            >
              <option value="">Choose a student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Event date
            <input
              type="date"
              max={today}
              className="mt-1 block w-full min-w-0 rounded-lg border p-3"
              {...bind('eventDate')}
            />
          </label>
          <label>
            Event name
            <input
              pattern=".*\S.*"
              maxLength={100}
              className="mt-1 block w-full rounded-lg border p-3"
              {...bind('event')}
            />
          </label>
          <label>
            Result
            <input
              pattern=".*\S.*"
              maxLength={70}
              className="mt-1 block w-full rounded-lg border p-3"
              {...bind('result')}
            />
          </label>
        </div>
      </div>
      {review && (
        <div className="break-words">
          <b>{recipient}</b>
          <p>
            {values.event} · {values.eventDate}
          </p>
          <p>{values.result}</p>
          <p className="mt-3">
            Only this student and academy administrators can see the certificate. Issued details
            cannot be edited.
          </p>
        </div>
      )}
      {message && <p role="alert">{message}</p>}
      <div className="flex flex-wrap gap-3">
        {review && (
          <button
            type="button"
            disabled={busy}
            className="rounded-lg border px-4 py-3"
            onClick={() => setReview(false)}
          >
            Edit details
          </button>
        )}
        <button
          disabled={busy}
          className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white dark:bg-white dark:text-slate-900"
          type="submit"
        >
          {busy ? 'Issuing…' : review ? 'Issue certificate' : 'Review result'}
        </button>
      </div>
    </form>
  )
}
