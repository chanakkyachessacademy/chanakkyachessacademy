'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@payloadcms/ui'
import './pgn-import.scss'

export function PgnImport() {
  const router = useRouter()
  const [pgn, setPgn] = useState('')
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState('')
  const [errors, setErrors] = useState<string[]>([])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSummary('')
    setErrors([])
    setBusy(true)
    try {
      const response = await fetch('/api/games/bulk-import', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pgn }),
      })
      const result = await response.json()
      setErrors(result.errors?.length ? result.errors : result.error ? [result.error] : [])
      if (response.ok) {
        setSummary(`Imported ${result.count}. Skipped ${result.skipped} already in Games.`)
        if (result.count) router.refresh()
      }
    } catch {
      setErrors(['Could not import games. Try again.'])
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="pgn-import">
      <summary>Import PGN</summary>
      <form onSubmit={submit}>
        <label htmlFor="game-import-pgn">Game notation (PGN)</label>
        <textarea id="game-import-pgn" required rows={7} maxLength={500000} value={pgn}
          onChange={event => setPgn(event.target.value)} />
        <Button type="submit" disabled={busy || !pgn.trim()}>{busy ? 'Importing…' : 'Import games'}</Button>
        {summary && <p role="status">{summary}</p>}
        {errors.length > 0 && <ul role="alert">{errors.map(error => <li key={error}>{error}</li>)}</ul>}
      </form>
    </details>
  )
}
