'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function RequestForm({ game }: { game: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault()
      const requestNote = String(new FormData(event.currentTarget).get('question')).trim()
      if (!requestNote) return setError('Enter a question for your coach.')
      setBusy(true)
      setError('')
      try {
        const response = await fetch('/api/game-reviews', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ game, requestNote }),
        })
        if (!response.ok && response.status !== 409) throw new Error()
        router.refresh()
      } catch {
        setError('Could not confirm the request. Please try again.')
        setBusy(false)
      }
    }}>
      <label className="block font-semibold" htmlFor="question">What would you like reviewed?</label>
      <textarea id="question" name="question" required maxLength={1000} readOnly={busy}
        className="min-h-32 w-full rounded-xl border bg-background p-3"
        placeholder="Mention the move number and what you were thinking." />
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button disabled={busy} type="submit">{busy ? 'Checking request…' : 'Submit for review'}</Button>
    </form>
  )
}
