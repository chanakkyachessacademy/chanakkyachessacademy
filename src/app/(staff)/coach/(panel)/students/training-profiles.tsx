'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { StudentItem } from './students-client'
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'

import { academyToday, years } from '@/lib/student-summary'

export function TrainingProfiles({
  students,
  initial,
  close,
}: {
  students: StudentItem[]
  initial: string
  close: () => void
}) {
  const router = useRouter()
  const [id, choose] = useState(initial)
  const student = students.find((s) => s.id === id) ?? students[0]
  const [unrated,markUnrated]=useState(!student.profile?.rating)
  const today = academyToday()
  const [cutoff, setCutoff] = useState(today)
  const [limit, setLimit] = useState(11)
  const [birth, setBirth] = useState(student.profile?.birthDate?.slice(0, 10) || '')
  const [message, notify] = useState('')
  const [busy, setBusy] = useState(false)
  const age = years(birth, cutoff)
  const input = 'block w-full mt-1 rounded-lg border bg-background px-3 py-2'
  return (
    <Sheet
      open
      onOpenChange={(v) => {
        if (!v) close()
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetTitle>Student profile</SheetTitle>
        <SheetDescription>Edit a roster student's name and training details. Contact an administrator for login changes.</SheetDescription>
        <label className="mt-4 block text-sm font-medium">
          Student
          <select
            aria-label="Student profile"
            className={input}
            value={student.id}
            onChange={(e) => {
              const next = students.find((s) => s.id === e.target.value)!
              choose(next.id)
              markUnrated(!next.profile?.rating)
              setBirth(next.profile?.birthDate?.slice(0, 10) || '')
              notify('')
            }}
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.groups?.join(', ') || 'Ungrouped'}{s.summary && ' · ' + s.summary}
              </option>
            ))}
          </select>
        </label>
        <form
          key={student.id}
          className="mt-4 grid gap-4 text-sm sm:grid-cols-2"
          onChange={() => notify('')}
          onSubmit={async (e) => {
            e.preventDefault()
            const form = e.currentTarget
            const data = new FormData(form)
            setBusy(true)
            try {
              const res = await fetch('/routes/homework', { method: 'POST', body: data })
              if (!res.ok) throw Error((await res.json()).error)
              const custom = form.elements.namedItem('group')
              if (custom instanceof HTMLInputElement) custom.value = ''
              notify('Profile saved.')
              router.refresh()
            } catch (error) {
              notify(error instanceof Error ? error.message : 'Save failed.')
            } finally {
              setBusy(false)
            }
          }}
        >
          <input type="hidden" name="student" value={student.id} />
          <label>Student name<input className={input} required name="studentName" maxLength={120} defaultValue={student.name} /></label>
          <input type="hidden" name="action" value="profile" />
          <fieldset className="sm:col-span-2 space-y-2">
            <legend className="font-medium">Training groups</legend>
            <div className="flex flex-wrap gap-2" key={JSON.stringify(student.groups)}>
              {student.groups?.map((g) => (
                <input key={g} type="hidden" name="originalGroup" value={g} />
              ))}
              {Array.from(
                new Set([
                  'Beginner',
                  'Intermediate',
                  'Advanced',
                  ...students.flatMap((s) => s.groups ?? []),
                ]),
              ).map((g) => (
                <label
                  key={g}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer has-[:checked]:border-primary/50 has-[:checked]:bg-primary/10"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    name="membership"
                    value={g}
                    defaultChecked={student.groups?.includes(g)}
                  />
                  {g}
                </label>
              ))}
            </div>
            <input
              aria-label="New training group"
              className={input}
              name="group"
              maxLength={60}
              placeholder="Add a custom group"
            />
            <p className="text-xs text-muted-foreground">
              Select any number of groups. Uncheck a group to remove this student.
            </p>
          </fieldset>
          <label>
            Date of birth
            <input
              className={input}
              name="birthDate"
              type="date"
              max={today}
              value={birth}
              onChange={(e) => setBirth(e.target.value)}
            />
          </label>
          <label>
            Age group
            <input
              className={input}
              name="ageGroup"
              placeholder="e.g. U11"
              maxLength={30}
              defaultValue={student.profile?.ageGroup ?? ''}
            />
          </label>
          <label className="sm:col-span-2 flex items-center gap-2"><input type="checkbox" name="unrated" checked={unrated} onChange={e=>markUnrated(e.target.checked)}/>Unrated</label>
          {unrated && <p className="sm:col-span-2 rounded-xl bg-amber-500/15 p-3" role="status">No rating recorded. Personalised practice will use the selected group level.</p>}
          <label>
            Chess rating
            <input
              className={input}
              type="number"
              min="1" required={!unrated} disabled={unrated}
              max="9999"
              name="rating"
              defaultValue={student.profile?.rating ?? ''}
            />
          </label>
          <label>
            Rating source
            <input
              className={input}
              name="source" required={!unrated} disabled={unrated}
              maxLength={60}
              placeholder="FIDE Standard, Lichess…"
              defaultValue={student.profile?.source || ''}
            />
          </label>
          <div className="sm:col-span-2 flex items-center gap-3">
            <Button disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</Button>
            <span role="status">{message}</span>
          </div>
        </form>
        <div className="mt-5 grid gap-3 rounded-2xl border bg-muted/40 p-4 text-sm sm:grid-cols-2">
          <h3 className="font-semibold sm:col-span-2">Tournament eligibility</h3>
          <label>
            Event age cutoff
            <input
              type="date"
              className={input}
              value={cutoff}
              onChange={(e) => setCutoff(e.target.value)}
            />
          </label>
          <label>
            Age category
            <select
              className={input}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              {[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((n) => (
                <option key={n} value={n}>
                  Under {n}
                </option>
              ))}
            </select>
          </label>
          <p
            role="status"
            className={
              'sm:col-span-2 rounded-lg p-3 font-semibold ' +
              (age === null
                ? 'bg-muted'
                : age < limit
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-300')
            }
          >
            Current age {years(birth, today) ?? 'unknown'} · U{limit}{' '}
            {age === null ? 'unknown' : age < limit ? 'eligible' : 'ineligible'}{' '}
            {age !== null && '(age ' + age + ' on cutoff)'}
          </p>
          <p className="sm:col-span-2 text-xs text-muted-foreground">
            Age check only. Use the date specified by the tournament organizer.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}
