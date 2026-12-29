'use client'

import React, { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { RotateCcw, Home, AlertTriangle } from 'lucide-react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const isChunkError =
    error.name === 'ChunkLoadError' || /Loading chunk .* failed/i.test(error.message || '')

  useEffect(() => {
    console.error('Frontend Error Caught:', error)
  }, [error])

  const handleRetry = () => {
    if (isChunkError) {
      window.location.reload()
      return
    }
    reset()
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border border-border/80 rounded-3xl p-8 text-center shadow-xl space-y-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center ring-8 ring-destructive/5">
          <span className="text-3xl font-serif">♚</span>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Unexpected Board State</span>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">Something Went Wrong</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {isChunkError
              ? 'Page assets were updated or interrupted while loading. Reload the page to fetch the latest bundle.'
              : 'We encountered a temporary calculation issue loading this chess section. The coach has been notified.'}
          </p>
        </div>

        {error.message && process.env.NODE_ENV === 'development' && (
          <div className="p-3 bg-muted/60 rounded-xl text-left border border-border/60">
            <p className="text-[11px] font-mono text-destructive break-all">
              {error.message}
            </p>
          </div>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <Button onClick={handleRetry} variant="default" className="gap-2 font-semibold shadow-xs">
            <RotateCcw className="w-4 h-4" />
            {isChunkError ? 'Reload Page' : 'Retry Move'}
          </Button>

          <Button asChild variant="outline" className="gap-2 font-semibold">
            <Link href="/">
              <Home className="w-4 h-4" />
              Return Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
