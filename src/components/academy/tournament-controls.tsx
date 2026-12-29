'use client'

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { Check, Copy, RefreshCw, Search, UserPlus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function EventTools({ slug }: { slug: string }) {
  const router = useRouter()
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => router.refresh()}>
        <RefreshCw size={15} /> Refresh
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={async () => {
          const href = new URL('/tournaments/' + slug, location.origin).href
          try {
            await navigator.clipboard.writeText(href)
            setCopied(true)
            setTimeout(() => setCopied(false), 2500)
          } catch {
            setLink(href)
          }
        }}
      >
        {copied ? <Check size={15} /> : <Copy size={15} />}
        {copied ? 'Link copied' : 'Copy student link'}
      </Button>
      {link && (
        <input
          aria-label="Student link"
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
          className="w-full rounded-lg border bg-background p-2"
        />
      )}
    </div>
  )
}

export const UnsavedScores = createContext(false)

export function RoundWorkspace({ children }: { children: ReactNode }) {
  const [dirty, setDirty] = useState(false)
  return (
    <UnsavedScores.Provider value={dirty}>
      <div
        className="space-y-5"
        onChange={(e) => {
          const target = e.target
          if (target instanceof HTMLSelectElement && target.name.startsWith('result-')) {
            setDirty(true)
          }
        }}
      >
        {children}
      </div>
    </UnsavedScores.Provider>
  )
}

export function SubmitEvent({
  label,
  disabled = false,
  requireSaved = false,
}: {
  label: string
  disabled?: boolean
  requireSaved?: boolean
}) {
  const { pending } = useFormStatus()
  const dirty = useContext(UnsavedScores)
  return (
    <Button type="submit" disabled={pending || disabled || (requireSaved && dirty)}>
      {pending ? 'Saving…' : label}
    </Button>
  )
}

const subscribe = () => () => {}
export function AddStudents({
  students,
  available,
  action,
  coach,
}: {
  students: { id: string; name: string }[]
  available: number
  action: (data: FormData) => Promise<void>
  coach: boolean
}) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const [search, setSearch] = useState('')
  const [ids, setIds] = useState<string[]>([])
  const shown = students.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))
  return (
    <details suppressHydrationWarning className="rounded-xl border bg-background">
      <summary className="flex cursor-pointer items-center gap-2 p-4 font-semibold text-primary">
        <UserPlus size={18} />
        Add students{' '}
        <span className="ml-auto text-xs text-muted-foreground">{available} seats left</span>
      </summary>
      {!ready && (
        <p className="p-4" role="status">
          Loading students…
        </p>
      )}
      <form hidden={!ready} action={action} className="space-y-3 border-0 px-4 pb-4">
        <p className="text-sm text-muted-foreground">
          {coach
            ? 'Choose students from your active batches. An admin can add other registered students.'
            : 'Choose registered student accounts, including students without a batch.'}
        </p>
        <label className="flex items-center gap-2 rounded-lg border bg-card px-3 focus-within:ring-2 focus-within:ring-primary">
          <Search size={16} />
          <input
            className="min-w-0 flex-1 border-0 bg-transparent py-3 outline-none"
            type="search"
            aria-label="Find a student"
            placeholder="Search by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {ids.map((id) => (
          <input key={id} type="hidden" name="player" value={id} />
        ))}
        <div className="grid max-h-52 gap-1 overflow-y-auto sm:grid-cols-2">
          {shown.map((s) => (
            <label
              key={s.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg p-3 hover:bg-muted has-[:checked]:bg-primary/10"
            >
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={ids.includes(s.id)}
                disabled={!ready || (ids.length >= available && !ids.includes(s.id))}
                onChange={(e) =>
                  setIds(e.target.checked ? [...ids, s.id] : ids.filter((id) => id !== s.id))
                }
              />
              {s.name}
            </label>
          ))}
          {!shown.length && (
            <p className="text-sm text-muted-foreground">
              No other students found. Refresh after a new registration.
            </p>
          )}
        </div>
        <SubmitEvent
          label={ids.length ? 'Add selected (' + ids.length + ')' : 'Add selected'}
          disabled={!ids.length}
        />
      </form>
    </details>
  )
}
