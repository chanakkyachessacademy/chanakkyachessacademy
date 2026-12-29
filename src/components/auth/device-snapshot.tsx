'use client'

import { useEffect, useState } from 'react'
import { usePortalDevice } from '@/components/auth/portal-device'
import { deletePortalEntry, readSnapshot, savePortalEntry } from '@/lib/db/portal'

export function usePortalSnapshot<T>(key: string, endpoint: string, refreshIntervalMs?: number) {
  const identity = usePortalDevice()
  const [view, setView] = useState<T>()
  const [cachedAt, setCachedAt] = useState<number>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let sequence = 0
    let controller: AbortController | undefined
    async function load(readSaved: boolean) {
      const request = ++sequence
      const current = () => active && request === sequence
      if (identity && readSaved) {
        const cached = await readSnapshot<T>(identity, key).catch(() => undefined)
        if (cached && current()) {
          setView(previous => previous ?? cached.data)
          setCachedAt(cached.savedAt)
        }
      }
      if (!current()) return
      controller?.abort()
      controller = new AbortController()
      try {
        const response = await fetch(endpoint, {
          signal: controller.signal,
          cache: 'no-store',
          headers: identity ? { 'X-Portal-Owner': identity.owner, 'X-Portal-Role': identity.portal } : undefined,
        })
        if (!current()) return
        if (response.status === 401 || response.status === 403) {
          setView(undefined)
          setCachedAt(undefined)
          if (identity) void deletePortalEntry(identity, key).catch(() => {})
        }
        if (!response.ok) throw new Error('The list could not be refreshed.')
        const data: T = await response.json()
        if (!current()) return
        setView(data)
        setCachedAt(undefined)
        setFailed(false)
        if (identity) void savePortalEntry(identity, key, 'snapshot', data).catch(() => {})
      } catch {
        if (current()) setFailed(true)
      }
    }
    const refresh = () => void load(true)
    const timer = refreshIntervalMs ? window.setInterval(() => {
      if (!document.hidden) void load(false)
    }, refreshIntervalMs) : undefined
    void refresh()
    window.addEventListener('online', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      controller?.abort()
      window.clearInterval(timer)
      window.removeEventListener('online', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [identity, key, endpoint, refreshIntervalMs])

  return { view, cachedAt, failed }
}

export function SnapshotStatus({ cachedAt, failed }: { cachedAt?: number; failed: boolean }) {
  if (cachedAt === undefined && !failed) return null
  return (
    <p role="status" className="text-sm text-muted-foreground">
      {cachedAt !== undefined
        ? `Last updated ${new Date(cachedAt).toLocaleString()}`
        : 'This view could not be refreshed. Reconnect to try again.'}
    </p>
  )
}
