'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Send, Users, Search, Settings2 } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { StudentItem } from './students-client'

const colors = [
  'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  'bg-sky-500/10 text-sky-700 dark:text-sky-300',
]
export function TrainingGroups({
  students,
  assign,
}: {
  students: StudentItem[]
  assign: (group: string) => void
}) {
  const router = useRouter()
  const labels = [...new Set(students.flatMap((s) => s.groups ?? []))].sort()
  const [editing, edit] = useState<string | null>(null)
  const [name, rename] = useState('')
  const [selected, select] = useState<string[]>([])
  const [original, remember] = useState<string[]>([])
  const [query, search] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState('')
  const [message, notify] = useState('')
  const existingGroup = labels.find((label) => label.toLowerCase() === name.trim().toLowerCase())
  const matches = students.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
  function open(label: string) {
    const ids = students.filter((s) => s.groups?.includes(label)).map((s) => s.id)
    select(ids)
    remember(ids)
    rename(label)
    edit(label)
    search('')
    fail('')
    notify('')
  }
  async function save() {
    const data = new FormData()
    data.set('action', 'group')
    data.set('group', name.trim())
    selected.filter((id) => !original.includes(id)).forEach((id) => data.append('student', id))
    original
      .filter((id) => !selected.includes(id))
      .forEach((id) => data.append('removeStudent', id))
    if (!data.has('student') && !data.has('removeStudent')) {
      edit(null)
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/routes/homework', { method: 'POST', body: data })
      if (!response.ok) throw Error((await response.json()).error)
      notify(name.trim() + ' saved.')
      edit(null)
      router.refresh()
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Could not save group.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="mb-6 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">
          Training groups{' '}
          <span className="ml-1 text-sm font-medium text-muted-foreground">{labels.length}</span>
        </h2>
        <Button onClick={() => open('')} size="sm" className="rounded-xl">
          <Plus className="mr-1.5 size-4" />
          New group
        </Button>
      </div>
      {message && (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {labels.map((label, i) => {
          const members = students.filter((s) => s.groups?.includes(label))
          return (
            <article key={label} className={'min-w-0 rounded-2xl border border-border/60 bg-linear-to-br to-card to-75% p-4 shadow-sm transition-shadow hover:shadow-md '+['from-emerald-500/12','from-violet-500/12','from-amber-500/12','from-sky-500/12'][i%4]}>
              <div className="flex items-center gap-3">
                <div
                  aria-hidden
                  className={
                    'grid size-11 shrink-0 place-items-center rounded-xl text-3xl ' +
                    colors[i % colors.length]
                  }
                >
                  {['♞', '♜', '♝', '♛'][i % 4]}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold" title={label}>
                    {label}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {members.length} {members.length === 1 ? 'student' : 'students'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={'Manage ' + label}
                  onClick={() => open(label)}
                >
                  <Settings2 className="size-4" />
                </Button>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3">
                <button
                  className="flex -space-x-1.5"
                  aria-label={'View members of ' + label}
                  onClick={() => open(label)}
                >
                  {members.slice(0, 3).map((s) => (
                    <span
                      key={s.id}
                      title={[s.name, s.summary].filter(Boolean).join(' · ')}
                      className="grid size-7 place-items-center rounded-full border-2 border-card bg-slate-800 text-[10px] font-semibold text-white"
                    >
                      {s.name
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')}
                    </span>
                  ))}
                  {members.length > 3 && (
                    <span className="grid size-7 place-items-center rounded-full border-2 border-card bg-muted text-[10px]">
                      +{members.length - 3}
                    </span>
                  )}
                </button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-lg bg-emerald-800 text-xs font-semibold text-white hover:bg-emerald-900"
                  onClick={() => assign(label)}
                  aria-label={'Send homework to ' + label}
                >
                  <Send className="mr-1.5 size-3.5" />
                  Send homework
                </Button>
              </div>
            </article>
          )
        })}
        {!labels.length && (
          <button
            onClick={() => open('')}
            className="col-span-full flex items-center gap-3 rounded-xl border border-dashed p-5 text-left text-sm text-muted-foreground"
          >
            <Users />
            Create a group to send puzzles to several students at once.
          </button>
        )}
      </div>
      <Dialog
        open={editing !== null}
        onOpenChange={(v) => {
          if (!v && !busy) edit(null)
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-auto rounded-2xl">
          <DialogTitle className="break-words pr-6">{editing || 'New training group'}</DialogTitle>
          <DialogDescription>
            Students can join several groups. Other memberships stay unchanged.
          </DialogDescription>
          {!editing && (
            <label className="text-sm font-medium">
              Group name
              <Input
                className="mt-2"
                placeholder="e.g. Saturday tactics"
                maxLength={60}
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
          )}
          {!editing && existingGroup && (
            <p role="status" className="text-sm text-muted-foreground">
              {existingGroup} already exists. Open that group to change its members.
            </p>
          )}
          <div className="relative">
            <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
            <Input
              className="pl-9"
              aria-label="Search members"
              placeholder="Search students"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <div className="max-h-[36dvh] divide-y overflow-auto rounded-xl border">
            {matches.map((s) => (
              <label
                className="flex cursor-pointer items-center gap-3 px-3 py-3 text-sm hover:bg-muted/50 has-checked:bg-primary/5"
                key={s.id}
              >
                <input
                  type="checkbox"
                  aria-label={s.name}
                  className="size-4 accent-primary"
                  checked={selected.includes(s.id)}
                  onChange={(e) =>
                    select(
                      e.target.checked ? [...selected, s.id] : selected.filter((id) => id !== s.id),
                    )
                  }
                />
                <span className="min-w-0 font-medium">
                  {s.name}{s.summary && ' · ' + s.summary}
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {s.groups?.join(' · ') || 'No groups yet'}
                  </span>
                </span>
              </label>
            ))}
            {!matches.length && <p className="p-4 text-sm">No matching students</p>}
          </div>
          {!editing && Boolean(existingGroup) && (
            <p className="text-xs text-destructive">
              This group exists. Open its settings to change members.
            </p>
          )}
          {editing && !selected.length && (
            <p className="text-sm text-destructive">
              Removing the last member removes this group from the roster. Homework history stays
              available.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">{selected.length} selected</span>
            <Button
              disabled={
                busy ||
                !name.trim() ||
                (!editing && (!selected.length || labels.includes(name.trim())))
              }
              onClick={save}
            >
              {busy
                ? 'Saving…'
                : editing
                  ? selected.length
                    ? 'Save changes'
                    : 'Remove group'
                  : 'Create group'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
