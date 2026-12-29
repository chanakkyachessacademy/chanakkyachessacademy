'use client'

import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { clearLocalAccount, localPrivateWork } from '@/lib/db/portal'
import { syncAttendance } from '@/lib/db/attendance'
import { usePortalDevice } from './portal-device'

export async function signOutFromDevice(owner?: string) {
  async function finish() {
    const response = await fetch('/api/users/logout', { method: 'POST' })
    if (!response.ok) throw new Error('Sign-out request failed')
    if (!owner) return
    try {
      await clearLocalAccount(owner)
    } finally {
      if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel('academy-device-session')
        channel.postMessage(owner)
        channel.close()
      }
    }
  }

  if (owner && navigator.locks) await navigator.locks.request(`academy-attendance:${owner}`, finish)
  else await finish()
}

export function PortalSignOut({ destination = '/login' }: { destination?: '/login' | '/coach/sign-in' }) {
  const identity = usePortalDevice()
  const [pending, setPending] = useState(false)
  const [work, setWork] = useState<{ drafts: number; attendance: number }>()
  const [issue, setIssue] = useState('')

  async function signOut() {
    setPending(true)
    try {
      await signOutFromDevice(identity?.owner)
      window.location.replace(destination)
    } catch {
      toast.error('Sign-out could not be completed. Check your connection and try again.')
      setPending(false)
    }
  }

  async function checkWork() {
    if (!identity) return signOut()
    const entries = await localPrivateWork(identity.owner).toArray().catch(() => [])
    if (!entries.length) return signOut()
    setIssue('')
    setWork({
      drafts: entries.filter(entry => entry.kind === 'draft').length,
      attendance: entries.filter(entry => entry.kind === 'attendance').length,
    })
  }

  async function syncAndContinue() {
    if (!identity || identity.portal !== 'coach' || !work) return
    setPending(true)
    try {
      const result = await syncAttendance(identity, true)
      if (!result.pending && !work.drafts) return await signOut()
      setWork({ ...work, attendance: result.pending })
      setIssue(result.issue || (result.pending ? 'Some attendance still needs to sync.' : 'Attendance synced. Submit or discard device drafts before signing out.'))
    } catch {
      setIssue('The queued attendance could not be synced. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => { void checkWork() }} disabled={pending}>
        <LogOut aria-hidden="true" className="size-4" /> Sign out
      </Button>
      <Dialog open={Boolean(work)} onOpenChange={open => { if (!open && !pending) setWork(undefined) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Work saved on this device</DialogTitle>
            <DialogDescription>
              You have {work?.drafts ?? 0} draft(s) and {work?.attendance ?? 0} attendance session(s) pending. Submit drafts before signing out if you want to keep them.
            </DialogDescription>
          </DialogHeader>
          {issue && <p role="status" className="text-sm">{issue}</p>}
          <DialogFooter>
            <Button variant="outline" type="button" disabled={pending} onClick={() => setWork(undefined)}>Keep working</Button>
            {Boolean(work?.attendance && identity?.portal === 'coach') &&
              <Button variant="outline" type="button" disabled={pending} onClick={() => { void syncAndContinue() }}>Sync attendance</Button>}
            <Button variant="destructive" type="button" disabled={pending} onClick={() => { void signOut() }}>Discard and sign out</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
