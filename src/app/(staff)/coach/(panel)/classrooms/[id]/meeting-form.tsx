'use client'
import {useActionState} from 'react'
import {Button} from '@/components/ui/button'
type State = {error?:string}
export function MeetingForm({save,jitsi}:{save:(state:State,form:FormData)=>Promise<State>;jitsi:boolean}){
  const [state,action,pending]=useActionState(save,{})
  return <form action={action} className="grid max-w-lg gap-3">
    <a href="https://meet.google.com/" target="_blank" rel="noopener noreferrer" className="underline">Create a Google Meet meeting ↗</a>
    <label>Meeting link
      <input required type="url" name="videoUrl" maxLength={1600} placeholder="Google Meet or another HTTPS meeting link" className="mt-1 w-full rounded-lg border bg-background p-3"/>
    </label>
    {state.error&&<p role="alert">{state.error}</p>}
    <Button disabled={pending}>Save meeting link</Button>
    {jitsi&&<Button variant="outline" formNoValidate name="jitsi" value="yes" disabled={pending}>Use self-hosted Jitsi</Button>}
  </form>
}
