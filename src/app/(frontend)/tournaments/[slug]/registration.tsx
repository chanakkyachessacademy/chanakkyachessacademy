'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'

export type RegistrationState = { message?: string; registered?: boolean }

export function TournamentRegistration({
  submit,
}: {
  submit: (state: RegistrationState) => Promise<RegistrationState>
}) {
  const [state, action, pending] = useActionState(submit, {})
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Tournament registration</h2>
      {!state.registered && (
        <>
          <p className="text-sm text-muted-foreground">The tournament page displays your academy profile name after you register.</p>
          <form action={action}>
            <Button disabled={pending}>{pending ? 'Registering…' : 'Register for free'}</Button>
          </form>
        </>
      )}
      {state.message && <p role="status" className="text-sm">{state.message}</p>}
    </section>
  )
}
