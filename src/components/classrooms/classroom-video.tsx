'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

export function ClassroomVideo({ id, userId, daily }: { id: string; userId: string; daily?: string }) {
  const resumeKey = `classroom-video:${userId}:${id}`
  const [url, setUrl] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const join = useCallback(async () => {
    if (daily) return setUrl(daily)
    setBusy(true)
    setError(false)
    try {
      const response = await fetch(`/api/classrooms/${id}/video`, { cache: 'no-store' })
      if (!response.ok) throw new Error()
      setUrl((await response.json()).url)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }, [id, daily])

  useEffect(() => {
    // Carry intent across a reload in this tab, never the signed meeting URL.
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    try {
      const saved = Number(sessionStorage.getItem(resumeKey))
      sessionStorage.removeItem(resumeKey)
      if (navigation?.type === 'reload' && saved && Date.now() - saved < 120_000) void join()
    } catch {
      // Manual join remains available when storage is blocked.
    }
  }, [join, resumeKey])

  useEffect(() => {
    if (!url) return
    function remember() {
      try {
        sessionStorage.setItem(resumeKey, String(Date.now()))
      } catch {
        // Private browsing may disable storage.
      }
    }
    window.addEventListener('pagehide', remember)
    return () => window.removeEventListener('pagehide', remember)
  }, [url, resumeKey])

  return (
    <section aria-label="Classroom video" className="mt-3 space-y-3 rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <strong>{daily ? 'Daily' : 'Jitsi Meet'}</strong>
        {url && <Button size="sm" variant="outline" aria-pressed={expanded} onClick={() => setExpanded(v => !v)}>
          {expanded ? 'Compact view' : 'Expand video'}
        </Button>}
      </div>
      {url ? (
        <>
          <iframe
            title="Classroom video call"
            src={url}
            referrerPolicy="no-referrer"
            allow="camera; microphone; display-capture; fullscreen; autoplay"
            allowFullScreen
            className={expanded ? 'h-[65dvh] w-full rounded-lg border' : 'h-64 w-full rounded-lg border'}
          />
          <Button variant="outline" onClick={() => setUrl(undefined)}>
            Leave video
          </Button>
        </>
      ) : (
        <Button disabled={busy} onClick={join}>
          {busy ? 'Connecting…' : 'Join video here'}
        </Button>
      )}
      {error && (
        <p role="alert">
          The video room is unavailable. Try again or use the academy meeting link.
        </p>
      )}
    </section>
  )
}
