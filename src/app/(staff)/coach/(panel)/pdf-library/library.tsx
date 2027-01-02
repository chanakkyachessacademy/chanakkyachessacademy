'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { WorksheetReader } from '@/components/WorksheetReader'

type Student = { id: string; name: string; approved: boolean; groups: string[] }
type Material = { id: string; title: string; assigned: string[] }
const field = 'w-full rounded-lg border bg-background px-3 py-2 text-sm'
const button =
  'rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50'

export function Library({ materials, students }: { materials: Material[]; students: Student[] }) {
  const router = useRouter()
  const [active, setActive] = useState(materials[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const current = materials.find((m) => m.id === active)
  const groups = [...new Set(students.flatMap((s) => s.groups))].sort()
  const assigned = new Set(current?.assigned)
  const chosen = students.filter((s) => selected.includes(s.id) && !assigned.has(s.id))
  const visible = materials.filter((m) =>
    m.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  function choose(id: string) {
    setActive(id)
    setSelected([])
    setFilter('')
    setMessage('')
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const data = new FormData(form)
    if (active) data.set('id', active)
    for (const s of chosen) data.append('students', s.id)
    setBusy(true)
    setMessage('')
    try {
      const res = await fetch('/api/coach-pdfs', {
        method: 'POST',
        body: data,
        headers: { 'X-Academy-Library': '1' },
      })
      const result = await res.json()
      if (!res.ok) {
        setMessage(result.error || 'Could not save. Please retry.')
        return
      }
      form.reset()
      choose(result.id)
      setQuery('')
      setMessage(
        chosen.length
          ? 'Assigned to ' + chosen.length + ' students. Only approved students can open it.'
          : 'Saved to the academy library. No students assigned.',
      )
      router.refresh()
    } catch {
      setMessage('Could not confirm the save. Refresh the library before retrying.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">PDF Library</h1>
          <p className="text-sm text-muted-foreground">
            Preview academy materials or share them with your students.
          </p>
        </div>
        <button disabled={busy} className={button} onClick={() => choose('')}>
          Upload PDF
        </button>
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(240px,1fr)_2fr]">
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Academy library ({materials.length})</h2>
          <input
            type="search"
            aria-label="Search materials"
            placeholder="Search by title"
            className={field}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="max-h-64 overflow-auto lg:max-h-[65vh]">
            {visible.map((m) => (
              <button
                key={m.id}
                disabled={busy}
                aria-pressed={active === m.id}
                onClick={() => choose(m.id)}
                className="block w-full rounded-lg p-3 text-left text-sm hover:bg-muted aria-pressed:bg-primary/10 aria-pressed:font-bold"
              >
                <span className="break-words">{m.title}</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {m.assigned.length} assigned in your roster
                </span>
              </button>
            ))}
            {!visible.length && (
              <p className="text-sm">
                {materials.length ? 'No matching titles.' : 'Upload the first PDF to get started.'}
              </p>
            )}
          </div>
        </section>
        <form onSubmit={submit} className="min-w-0 rounded-xl border bg-card p-5">
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            {current ? (
              <>
                <h2 className="font-semibold">Preview and share</h2>
                <WorksheetReader key={current.id} title={current.title} id={current.id} />
              </>
            ) : !active ? (
              <>
                <h2 className="font-semibold">New library material</h2>
                <label className="block text-sm">
                  Title
                  <input required name="title" maxLength={150} className={field} />
                </label>
                <label className="block text-sm">
                  PDF file · Up to 2 MB
                  <input
                    type="file"
                    required
                    accept=".pdf,application/pdf"
                    name="pdf"
                    className={field}
                  />
                </label>
                <p className="text-sm text-muted-foreground">
                  Leave recipients empty to save for staff only.
                </p>
              </>
            ) : (
              <p>Updating library…</p>
            )}
            <h3 className="font-semibold">Recipients</h3>
            {groups.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {groups.map((g) => (
                  <button
                    type="button"
                    key={g}
                    className="rounded-full border px-3 py-1 text-sm hover:bg-muted"
                    onClick={() =>
                      setSelected([
                        ...new Set([
                          ...selected,
                          ...students
                            .filter((s) => s.groups.includes(g) && !assigned.has(s.id))
                            .map((s) => s.id),
                        ]),
                      ])
                    }
                  >
                    + {g}
                  </button>
                ))}
              </div>
            )}
            {students.length ? (
              <>
                <input
                  type="search"
                  className={field}
                  placeholder="Find a student"
                  aria-label="Find a student"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
                <div className="max-h-60 divide-y overflow-auto">
                  {students
                    .filter((s) => s.name.toLowerCase().includes(filter.trim().toLowerCase()))
                    .map((s) => (
                      <label key={s.id} className="flex items-center gap-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          disabled={assigned.has(s.id)}
                          checked={assigned.has(s.id) || selected.includes(s.id)}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? [...selected, s.id]
                                : selected.filter((id) => id !== s.id),
                            )
                          }
                        />
                        {s.name}
                        <span className="ml-auto text-xs text-muted-foreground">
                          {assigned.has(s.id) ? 'Assigned ' : ''}
                          {!s.approved ? 'Awaiting approval' : ''}
                        </span>
                      </label>
                    ))}
                </div>
              </>
            ) : (
              <p>No students in your active batches.</p>
            )}
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>
                {chosen.length} selected · {chosen.filter((s) => s.approved).length} approved
              </span>
              {!!selected.length && (
                <button type="button" className="underline" onClick={() => setSelected([])}>
                  Clear selection
                </button>
              )}
              <button
                type="submit"
                disabled={!!active && (!current || !chosen.length)}
                className={button + ' ml-auto'}
              >
                {busy
                  ? 'Saving…'
                  : active
                    ? 'Share PDF'
                    : chosen.length
                      ? 'Upload and share'
                      : 'Save to library'}
              </button>
            </div>
          </fieldset>
          <p role="status" className="mt-3 text-sm">
            {message}
          </p>
        </form>
      </div>
    </main>
  )
}
