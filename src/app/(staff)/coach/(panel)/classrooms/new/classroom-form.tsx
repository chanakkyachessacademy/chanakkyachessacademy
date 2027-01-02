'use client'

import { useActionState, useEffect, useState } from 'react'
import { CalendarClock, LockKeyhole, Radio, Users, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { weeklyClasses } from '@/lib/weekly-classes'
import { createClassroom } from '../actions'

type BatchOption = { id: string; name: string; students: { id: string; name: string }[] }

const selectClass = 'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const optionClass = 'flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-medium has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-ring'

export function ClassroomForm({ batches, jitsi }: { batches: BatchOption[]; jitsi: boolean }) {
  const [provider, setProvider] = useState('meet')
  const options = [
    ['meet', 'Google Meet', 'Open in a new tab'],
    ['jitsi', 'Self-hosted Jitsi', jitsi ? 'Join beside the board' : 'Server setup required'],
    ['link', 'Other meeting', 'Daily or another HTTPS link'],
  ]
  const [batchId, setBatchId] = useState(batches.length === 1 ? batches[0].id : '')
  const [students, setStudents] = useState<string[]>([])
  const [audience, setAudience] = useState<'batch' | 'private'>('batch')
  const [timing, setTiming] = useState<'start' | 'schedule' | 'weekly'>('start')
  const [title, setTitle] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [state, submit, pending] = useActionState(createClassroom, {})
  const batch = batches.find(({ id }) => id === batchId)
  const isPrivate = audience === 'private'
  const weekly = timing === 'weekly'
  const [days, setDays] = useState<string[]>([])
  const [from, setFrom] = useState('')
  const [until, setUntil] = useState('')
  const [time, setTime] = useState('')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!weekly) return
    const refresh = () => setNow(Date.now())
    refresh()
    const timer = window.setInterval(refresh, 15000)
    return () => window.clearInterval(timer)
  }, [weekly])
  const { dates, error, skipped } = weeklyClasses(from, until, time, days, now)
  const scheduled = timing === 'schedule'

  return (
    <form action={submit} className="academy-room grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <fieldset disabled={pending} className="min-w-0 space-y-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="space-y-2">
          <label htmlFor="classroom-title" className="text-sm font-medium">Classroom title</label>
          <Input id="classroom-title" name="title" value={title} onChange={(event) => setTitle(event.currentTarget.value)}
            placeholder="e.g. Opening principles" className="h-11" maxLength={120} required />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Who can join?</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className={optionClass}>
              <input type="radio" name="audience" value="batch" checked={!isPrivate} onChange={() => setAudience('batch')} className="accent-primary" />
              <Users aria-hidden="true" className="hidden size-4 sm:block" /> Full batch
            </label>
            <label className={optionClass}>
              <input type="radio" name="audience" value="private" checked={isPrivate} onChange={() => setAudience('private')} className="accent-primary" />
              <LockKeyhole aria-hidden="true" className="hidden size-4 sm:block" /> Selected students
            </label>
          </div>
          {isPrivate ? (
            <div className="space-y-3 pt-1">
              <p className="text-sm text-muted-foreground">Choose individual students from any of your assigned batches.</p>
              {students.map((id) => <input key={id} type="hidden" name="students" value={id} />)}
              <div className="max-h-80 space-y-3 overflow-auto rounded-xl border p-3">
                {batches.filter((group) => group.students.length > 0).map((group) => (
                  <fieldset key={group.id} className="space-y-1">
                    <legend className="text-sm font-semibold">{group.name}</legend>
                    {group.students.map(({ id, name }) => (
                      <label key={id} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 text-sm hover:bg-muted">
                        <input type="checkbox" checked={students.includes(id)} className="accent-primary"
                          onChange={(event) => {
                            const checked = event.currentTarget.checked
                            setStudents((previous) => checked ? [...previous, id] : previous.filter((student) => student !== id))
                          }} />
                        {name}
                      </label>
                    ))}
                  </fieldset>
                ))}
                {!batches.some((group) => group.students.length) && <p className="text-sm text-muted-foreground">No enrolled students in your assigned batches.</p>}
              </div>
            </div>
          ) : (
            <div className="space-y-2 pt-1">
              <label htmlFor="classroom-batch" className="text-sm font-medium">Batch</label>
              <select id="classroom-batch" name="batch" className={selectClass} value={batchId}
                onChange={(event) => setBatchId(event.currentTarget.value)} required>
                <option value="" disabled>Select a batch</option>
                {batches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
          )}
        </fieldset>
        <fieldset className="space-y-2 border-t pt-4">
          <legend className="text-sm font-medium">When will the class start?</legend>
          <div className="grid sm:grid-cols-3 gap-2">
            <label className={optionClass}>
              <input type="radio" name="intent" value="start" checked={timing === 'start'} onChange={() => setTiming('start')} className="accent-primary" />
              <Radio aria-hidden="true" className="hidden size-4 sm:block" /> Right now
            </label>
            <label className={optionClass}>
              <input type="radio" name="intent" value="schedule" checked={scheduled} onChange={() => setTiming('schedule')} className="accent-primary" />
              <CalendarClock aria-hidden="true" className="hidden size-4 sm:block" /> Schedule for later
            </label>
            <label className={optionClass}>
              <input type="radio" name="intent" value="weekly" checked={weekly} onChange={() => setTiming('weekly')} className="accent-primary" />
              Repeat weekly
            </label>
          </div>
          {weekly && <div className="space-y-4 pt-2 text-sm">
            <fieldset>
              <legend className="mb-2 font-medium">Class days</legend>
              <div className="flex flex-wrap gap-2">
                {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label,index) => {
                  const day = String((index + 1) % 7)
                  return <label className={optionClass} key={day}>
                    <input type="checkbox" name="days" value={day} checked={days.includes(day)}
                      onChange={e => setDays(e.target.checked ? [...days, day] : days.filter(d => d !== day))} />
                    {label}
                  </label>
                })}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="min-w-0">Start date<Input type="date" name="from" required value={from} onChange={e=>setFrom(e.target.value)} /></label>
              <label className="min-w-0">End date<Input type="date" name="until" required value={until} onChange={e=>setUntil(e.target.value)} /></label>
              <label className="min-w-0">Start time (IST)<Input type="time" name="time" required value={time} onChange={e=>setTime(e.target.value)} /></label>
            </div>
            {!!skipped && <p>Skipping {skipped} past {skipped === 1 ? 'class' : 'classes'}. Only upcoming sessions will be scheduled.</p>}
            <p>Up to one year, including both dates. Each class uses the same meeting settings.</p>
            <p aria-live="polite" className="font-medium">{error || dates.length + ' classes · ' +
              [dates[0], dates[dates.length-1]].map(date=>date.toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',dateStyle:'medium'})).join(' – ')}</p>
          </div>}
          {scheduled && (
            <div className="space-y-2 pt-1">
              <label htmlFor="classroom-start" className="text-sm font-medium">Scheduled start (IST)</label>
              <Input id="classroom-start" name="startsAt" type="datetime-local" className="h-11 min-w-0"
                value={startsAt} onChange={(event) => setStartsAt(event.currentTarget.value)} required />
              <p className="text-sm text-muted-foreground">Open the room and start the class when you’re ready.</p>
            </div>
          )}
        </fieldset>
        <div className="space-y-2">
          <p className="text-sm font-medium">Video and audio meeting · Required</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {options.map(([id, label, hint]) => (
              <label key={id} className={`flex items-center gap-3 rounded-xl border p-3 has-checked:border-teal-600 has-checked:bg-teal-500/10 ${id === 'jitsi' && !jitsi ? 'opacity-60' : 'cursor-pointer'}`}>
                <input type="radio" name="videoProvider" value={id} checked={provider === id}
                  className="accent-teal-600" disabled={id === 'jitsi' && !jitsi}
                  onChange={() => { setProvider(id); setVideoUrl('') }} />
                <span className="text-sm font-medium">{label}<span className="block text-xs font-normal text-muted-foreground">{hint}</span></span>
              </label>
            ))}
          </div>
          {(provider === 'meet' || provider === 'link') && <>
            <label htmlFor="classroom-meeting" className="text-sm font-medium">Meeting link</label>
            <Input id="classroom-meeting" required name="videoUrl" type="url" inputMode="url" className="h-11" maxLength={1600}
              value={videoUrl} onChange={(event) => setVideoUrl(event.currentTarget.value)} placeholder={provider === 'meet' ? 'https://meet.google.com/abc-defg-hij' : 'https://…'} aria-describedby="meeting-hint" />
            <p id="meeting-hint" className="text-sm text-muted-foreground">{provider === 'meet' ?
              <><a className="font-semibold underline" href="https://meet.google.com/" target="_blank" rel="noopener noreferrer">Open Google Meet ↗</a> to create a meeting for later. Paste its link here.</> :
              'Configured Daily rooms open beside the board. Other links open in a new tab.'}</p>
          </>}
        </div>
      </fieldset>
      <aside className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-6">
        <h2 className="text-base font-semibold">Classroom summary</h2>
        <dl className="space-y-3 text-sm">
          <div><dt className="text-muted-foreground">Access</dt><dd className="font-medium">{isPrivate ? `${students.length} selected` : batch?.name || 'Choose a batch'}</dd></div>
          <div className="flex items-start gap-2"><CalendarClock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <dt className="sr-only">Start</dt><dd>{weekly || scheduled ? 'Coach opens the room at class time' : 'Students can join as soon as you start'}</dd></div>
          <div className="flex items-start gap-2"><Video aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <dt className="sr-only">Meeting</dt><dd>{options.find(([id]) => provider === id)?.[1]}</dd></div>
        </dl>
        {state.error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>}
        <Button className="h-11 w-full" disabled={pending || (weekly && !!error) || (isPrivate ? students.length === 0 : !batchId)}>
          {pending ? 'Creating classes...' : weekly ? 'Schedule classes (' + dates.length + ')' : scheduled ? 'Schedule classroom' : 'Start now'}
        </Button>
      </aside>
    </form>
  )
}
