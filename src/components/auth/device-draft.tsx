'use client'

import { useEffect, useRef, useState } from 'react'
import { usePortalDevice } from '@/components/auth/portal-device'
import { deletePortalEntry, getPortalEntry, savePortalEntry } from '@/lib/db/portal'

type StoredDraft<T> = { values: T; version?: string }
type DraftStatus = 'idle' | 'saved' | 'restored' | 'changed' | 'unavailable'

export function useDeviceDraft<T>(key: string, restore: (value: T) => void, version?: string) {
  const identity = usePortalDevice()
  const [status, setStatus] = useState<DraftStatus>('idle')
  const [conflict, setConflict] = useState<StoredDraft<T>>()
  const restoreRef = useRef(restore)
  restoreRef.current = restore
  const edit = useRef(0)

  useEffect(() => {
    if (!identity) return
    let active = true
    const revision = edit.current
    getPortalEntry<StoredDraft<T>>(identity, key).then(entry => {
      if (!active || !entry || revision !== edit.current) return
      if (entry.data.version !== version) {
        setConflict(entry.data)
        setStatus('changed')
      } else {
        restoreRef.current(entry.data.values)
        setStatus('restored')
      }
    }).catch(() => { if (active) setStatus('unavailable') })
    return () => { active = false }
  }, [identity, key, version])

  function save(values: T) {
    if (!identity) return
    const revision = ++edit.current
    setConflict(undefined)
    void savePortalEntry(identity, key, 'draft', { values, version }).then(() => {
      if (edit.current === revision) setStatus('saved')
    }).catch(() => setStatus('unavailable'))
  }

  async function clear() {
    if (!identity) return
    ++edit.current
    setConflict(undefined)
    try {
      await deletePortalEntry(identity, key)
      setStatus('idle')
    } catch {
      setStatus('unavailable')
    }
  }

  function restoreChanged() {
    if (!conflict) return
    restoreRef.current(conflict.values)
    save(conflict.values)
  }

  return { status, save, clear, restoreChanged }
}

export function DraftNotice({ status, discard, restore }: { status: DraftStatus; discard?: () => void; restore?: () => void }) {
  const message = {
    idle: '',
    saved: 'Draft saved on this device.',
    restored: 'Draft restored from this device.',
    changed: 'The server version changed. Review it before restoring your device draft.',
    unavailable: 'Device draft storage is unavailable. You can still save online.',
  }[status]
  if (!message) return null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span role="status">{message}</span>
      {status === 'changed' && restore && <button className="underline" type="button" onClick={restore}>Restore device draft</button>}
      {status !== 'unavailable' && discard && <button className="underline" type="button" onClick={discard}>Discard device draft</button>}
    </div>
  )
}
