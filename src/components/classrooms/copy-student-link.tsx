'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function CopyStudentLink({ id }: { id: string }) {
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState('')

  async function copy() {
    const url = new URL('/dashboard/classrooms/' + id, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setFallback('')
    } catch {
      setCopied(false)
      setFallback(url)
    }
  }

  const Icon = copied ? Check : Copy
  return (
    <div className="min-w-0 space-y-2">
      <Button type="button" variant="outline" className="min-h-10" onClick={copy}>
        <Icon aria-hidden="true" className="size-4" />
        {copied ? 'Link copied' : 'Copy student link'}
      </Button>
      <span className="sr-only" role="status">{copied ? 'Student link copied to clipboard.' : ''}</span>
      {fallback && <Input aria-label="Student link" value={fallback} readOnly onFocus={(event) => event.currentTarget.select()} />}
    </div>
  )
}
