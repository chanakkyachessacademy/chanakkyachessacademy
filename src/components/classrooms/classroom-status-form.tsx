'use client'

import { useActionState, useState } from 'react'
import { Radio, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

export function ClassroomStatusForm({
  active,
  update,
}: {
  active: boolean
  update: (state: { error?: string }) => Promise<{ error?: string }>
}) {
  const [state, submit, pending] = useActionState(update, {})
  const [confirm, setConfirm] = useState(false)
  if (active) {
    return (
      <Dialog open={confirm} onOpenChange={(open) => { if (!pending) setConfirm(open) }}>
        <DialogTrigger asChild>
          <Button variant="outline" className="min-h-10"><Square aria-hidden="true" className="size-4" /> End class</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>End this class?</DialogTitle>
          <DialogDescription>Students will lose access to the classroom and shared board. Publish your recap and assign any homework before ending.</DialogDescription>
          <form action={submit} className="space-y-3">
            {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="outline" disabled={pending}>Keep class open</Button></DialogClose>
              <Button variant="destructive" disabled={pending}>{pending ? 'Ending class…' : 'End class'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    )
  }
  return (
    <form action={submit} className="space-y-2">
      <Button className="min-h-10" disabled={pending}><Radio aria-hidden="true" className="size-4" />{pending ? 'Opening classroom…' : 'Start class'}</Button>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
    </form>
  )
}
