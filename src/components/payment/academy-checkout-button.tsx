'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function AcademyCheckoutButton({ id, kind }: { id: string; kind: 'fee' | 'tournament' }) {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  async function pay() {
    setPending(true)
    setMessage('')
    try {
      const response = await fetch('/api/academy/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, kind }),
      })
      const data = await response.json()
      if (!response.ok || !data.url) throw new Error(data.error || 'Checkout is unavailable.')
      window.location.assign(data.url)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Checkout is unavailable.')
      setPending(false)
    }
  }
  return (
    <div className="space-y-2">
      <Button type="button" disabled={pending} onClick={pay}>
        {pending ? 'Opening checkout…' : kind === 'fee' ? 'Pay fee' : 'Register and pay'}
      </Button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  )
}
