'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function Enrol({ course, className }: { course: string; className: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function join() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/course-enrolments?depth=0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course }),
      })
      if (!response.ok) {
        setError(response.status === 403 ? 'Check your sign-in and membership.' : 'Could not confirm enrolment. Please retry.')
      }
      router.refresh()
    } catch {
      setError('Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  return <>
    <button type="button" disabled={busy} onClick={join} className={className}>
      {busy ? 'Enrolling…' : 'Enrol in course'}
    </button>
    <p role="status" className="mt-3 text-center text-sm text-muted-foreground">
      {error || 'No extra charge. Your current plan stays the same.'}
    </p>
  </>
}
