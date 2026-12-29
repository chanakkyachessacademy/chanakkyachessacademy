'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { CoachAvailability } from '@/payload-types'
import { Button } from '@/components/ui/button'

type Row = Pick<CoachAvailability, 'id' | 'scheduleDays' | 'startTime' | 'endTime'>

function useCalendarAction() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function submit(path: string, data: object, success: string) {
    setBusy(true)
    setMessage('')
    try {
      const result = await fetch('/api/' + path, {
        method: path.includes('/') ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const body = await result.json()
      if (!result.ok)
        throw new Error(body.errors?.[0]?.message || 'Check your schedule and try again.')
      setMessage(success)
      router.refresh()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update this calendar.')
    } finally {
      setBusy(false)
    }
  }
  return { busy, message, submit, setMessage }
}

export function AvailabilityEditor({ coach, rows }: { coach: string; rows: Row[] }) {
  const { busy, message, submit, setMessage } = useCalendarAction()
  const [day, setDay] = useState('monday')
  const [start, setStart] = useState('16:00')
  const end = start ? String(Number(start.slice(0, 2)) + 1).padStart(2, '0') + start.slice(2) : ''
  const valid = start && end < '24:00'
  const conflict =
    valid &&
    rows.some(
      (row) =>
        row.scheduleDays.some((d) => d === day) && start < row.endTime && end > row.startTime,
    )
  return (
    <section
      id="availability"
      className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-5 shadow-xs"
    >
      <h2 className="text-lg font-bold">Weekly availability</h2>
      <p className="text-sm text-muted-foreground">
        Publish a one-hour window for private coaching. All times are in IST.
      </p>
      <form
        className="space-y-4"
        onChange={() => setMessage('')}
        onSubmit={(event) => {
          event.preventDefault()
          if (busy || !valid || conflict) return
          void submit(
            'coach-availability',
            {
              coach,
              scheduleDays: [day],
              startTime: start,
              endTime: end,
              slotDurationMins: 60,
              bufferMins: 0,
              isActive: true,
            },
            'Weekly slot published.',
          )
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Day of week
            <select
              className="mt-1 block h-11 w-full rounded-lg border bg-background px-3 capitalize"
              value={day}
              onChange={(event) => setDay(event.target.value)}
            >
              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(
                (d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className="text-sm font-medium">
            Start time (IST)
            <input
              type="time"
              required
              max="22:59"
              className="mt-1 block h-11 w-full rounded-lg border bg-background px-3"
              value={start}
              onChange={(event) => setStart(event.target.value)}
            />
          </label>
        </div>
        <p className="text-sm capitalize">
          {valid ? day + ' · ' + start + ' – ' + end + ' IST' : 'Choose a time before 23:00.'}
        </p>
        <Button disabled={busy || !valid || Boolean(conflict)} type="submit">
          {conflict ? 'Already covered' : 'Publish weekly slot'}
        </Button>
      </form>
      {message && (
        <p role="status" className="text-sm font-semibold">
          {message}
        </p>
      )}
      {rows.map((row) => (
        <div
          key={row.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/40 px-3 py-2 text-sm"
        >
          <span className="capitalize">
            {row.scheduleDays.join(', ')} · {row.startTime} – {row.endTime} IST
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() =>
              void submit(
                'coach-availability/' + row.id,
                { isActive: false },
                'Availability removed. Existing bookings are unchanged.',
              )
            }
          >
            Unpublish
          </Button>
        </div>
      ))}
    </section>
  )
}

export function CancelSession({ id }: { id: string }) {
  const [confirm, setConfirm] = useState(false)
  const { busy, message, submit } = useCalendarAction()
  if (!confirm)
    return (
      <Button variant="outline" onClick={() => setConfirm(true)}>
        Cancel session
      </Button>
    )
  return (
    <div className="space-y-3 rounded-xl border p-3 text-sm">
      <p>
        Remove this session from both calendars? This does not issue a refund or send a message.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} variant="outline" onClick={() => setConfirm(false)}>
          Keep session
        </Button>
        <Button
          disabled={busy}
          variant="destructive"
          onClick={() =>
            void submit('one-on-one-sessions/' + id, { status: 'cancelled' }, 'Session cancelled.')
          }
        >
          Confirm cancellation
        </Button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  )
}
