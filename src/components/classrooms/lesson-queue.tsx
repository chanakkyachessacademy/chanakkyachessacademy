'use client'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { getPortalEntry, savePortalEntry } from '@/lib/db/portal'
import { validateClassroomFen } from '@/lib/chess/fen-utils'
type Position = { fen: string; arrows: { from: string; to: string }[] }
type Step = Position & { title: string; notes: string }
type Plan = { title: string; steps: Step[]; index: number }
const empty = (): Plan => ({ title: 'New lesson', steps: [], index: -1 })
function valid(step: Step) {
  return (
    typeof step?.fen === 'string' &&
    step.fen.length < 151 &&
    validateClassroomFen(step.fen) &&
    typeof step.title === 'string' &&
    step.title.length <= 80 &&
    typeof step.notes === 'string' &&
    step.notes.length <= 500 &&
    Array.isArray(step.arrows) &&
    step.arrows.length <= 20 &&
    step.arrows.every(
      (a) =>
        typeof a?.from === 'string' &&
        typeof a.to === 'string' &&
        /^[a-h][1-8]$/.test(a.from) &&
        /^[a-h][1-8]$/.test(a.to),
    )
  )
}
export function LessonQueue({
  userId,
  position,
  load,
  busy,
  endpoint,
}: {
  userId: string
  position: Position
  load: (p: Position) => void
  busy: boolean
  endpoint: string
}) {
  const [plans, setPlans] = useState<Plan[]>([empty()])
  const [current, setCurrent] = useState(0)
  const [ready, setReady] = useState(false)
  const [message, status] = useState('')
  const [frames, setFrames] = useState<string[]>([])
  const [drag, setDrag] = useState(-1)
  const key = 'class-plans:v1'
  useEffect(() => {
    let active = true
    getPortalEntry<{ plans: Plan[]; current: number }>({ owner: userId, portal: 'coach' }, key)
      .then((row) => {
        if (active && row) {
          setPlans(row.data.plans)
          setCurrent(row.data.current)
        }
      })
      .catch(() => status('Browser storage unavailable. Export a backup.'))
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [userId])
  function save(items: Plan[], index = current) {
    setPlans(items)
    setCurrent(index)
    void savePortalEntry({ owner: userId, portal: 'coach' }, key, 'preference', {
      plans: items,
      current: index,
    }).catch(() => status('Save failed. Export a backup.'))
  }
  const plan = plans[current]
  const { steps, index } = plan
  const update = (patch: Partial<Plan>) =>
    save(plans.map((p, i) => (i === current ? { ...p, ...patch } : p)))
  function preview(i: number) {
    const step = steps[i]
    if (!step) return
    load({ fen: step.fen, arrows: step.arrows })
    update({ index: i })
  }
  function reorder(from: number, to: number) {
    if (from < 0 || to < 0 || to >= steps.length) return
    const next = steps.slice()
    next.splice(to, 0, ...next.splice(from, 1))
    update({ steps: next, index: next.indexOf(steps[index]) })
  }
  function add(p: Plan) {
    if (plans.length >= 30) return status('Limit reached. Export and remove an old plan.')
    save([...plans, p], plans.length)
  }
  const field = 'w-full rounded-lg border bg-background p-2'
  return (
    <details className="rounded-xl border bg-card p-3 text-sm">
      <summary className="cursor-pointer font-semibold">
        Lesson plans · {steps.length} steps
      </summary>
      <fieldset disabled={!ready || busy} className="mt-3 min-w-0 space-y-2">
        <p>Private to this browser. Export before clearing data or switching devices.</p>
        <select
          className={field}
          aria-label="Choose plan"
          value={current}
          onChange={(e) => save(plans, +e.target.value)}
        >
          {plans.map((p, i) => (
            <option value={i} key={i}>
              {i + 1}. {p.title}
            </option>
          ))}
        </select>
        <input
          className={field}
          aria-label="Plan title"
          maxLength={80}
          value={plan.title}
          onChange={(e) => update({ title: e.target.value })}
        />
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="outline" onClick={() => add(empty())}>
            New plan
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => add({ ...plan, title: (plan.title + ' copy').slice(0, 80), index: -1 })}
          >
            Duplicate
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (confirm('Remove this local plan?'))
                save(plans.length === 1 ? [empty()] : plans.filter((_, i) => i !== current), 0)
            }}
          >
            Delete plan
          </Button>
        </div>
        <Button
          disabled={steps.length >= 80}
          onClick={() =>
            update({
              steps: [
                ...steps,
                {
                  fen: position.fen,
                  arrows: position.arrows,
                  title: 'Position ' + (steps.length + 1),
                  notes: '',
                },
              ],
              index: steps.length,
            })
          }
        >
          Add current position
        </Button>
        <div className="max-h-52 overflow-auto">
          {steps.map((step, i) => (
            <div
              key={i}
              className="flex items-center gap-1 py-1"
              draggable
              onDragStart={() => setDrag(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                reorder(drag, i)
                setDrag(-1)
              }}
            >
              <button
                className={
                  'flex-1 truncate rounded p-2 text-left ' +
                  (index === i ? 'bg-primary text-primary-foreground' : 'bg-muted')
                }
                onClick={() => preview(i)}
              >
                {i + 1}. {step.title}
              </button>
              <button
                aria-label={'Move up ' + (i + 1)}
                className="p-2"
                onClick={() => reorder(i, i - 1)}
              >
                ↑
              </button>
              <button
                aria-label={'Move down ' + (i + 1)}
                className="p-2"
                onClick={() => reorder(i, i + 1)}
              >
                ↓
              </button>
              <button
                aria-label={'Remove step ' + (i + 1)}
                className="p-2"
                onClick={() => update({ steps: steps.filter((_, j) => j !== i), index: -1 })}
              >
                ×
              </button>
            </div>
          ))}
        </div>
        {steps[index] && (
          <>
            <input
              className={field}
              aria-label="Step title"
              maxLength={80}
              value={steps[index].title}
              onChange={(e) =>
                update({
                  steps: steps.map((s, i) => (i === index ? { ...s, title: e.target.value } : s)),
                })
              }
            />
            <textarea
              className={field}
              aria-label="Private notes"
              placeholder="Private coach notes"
              maxLength={500}
              value={steps[index].notes}
              onChange={(e) =>
                update({
                  steps: steps.map((s, i) => (i === index ? { ...s, notes: e.target.value } : s)),
                })
              }
            />
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={!steps.length} onClick={() => preview(0)}>
            First step
          </Button>
          <Button size="sm" disabled={!steps[index + 1]} onClick={() => preview(index + 1)}>
            Next step
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const a = document.createElement('a')
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify({ version: 1, plan })], { type: 'application/json' }),
              )
              a.download = 'lesson.json'
              a.click()
              setTimeout(() => URL.revokeObjectURL(a.href), 1000)
            }}
          >
            Export plan
          </Button>
        </div>
        <label>
          Import plan
          <input
            type="file"
            className="w-full"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                if (file.size > 500000) throw Error()
                const { version, plan: p } = JSON.parse(await file.text()) as {
                  version: number
                  plan: Plan
                }
                if (
                  version !== 1 ||
                  typeof p.title !== 'string' ||
                  p.title.length > 80 ||
                  !Array.isArray(p.steps) ||
                  p.steps.length > 80 ||
                  !p.steps.every(valid)
                )
                  throw Error()
                add({
                  title: p.title,
                  steps: p.steps.map(({ title, fen, arrows, notes }) => ({
                    title,
                    fen,
                    arrows: arrows.map(({ from, to }) => ({ from, to })),
                    notes,
                  })),
                  index: -1,
                })
              } catch {
                status('Choose a valid exported lesson under 500 KB.')
              }
            }}
          />
        </label>
        <Button
          variant="outline"
          onClick={async () => {
            try {
              const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'replay' }),
              })
              if (!res.ok) throw Error()
              const data = await res.json()
              setFrames(data.frames)
              status(data.frames.length ? '' : 'Share a new position to start recording.')
            } catch {
              status('Cannot load class replay.')
            }
          }}
        >
          Load class replay
        </Button>
        {frames.length > 0 && (
          <select
            className={field}
            value=""
            aria-label="Replay position"
            onChange={(e) => load({ fen: frames[+e.target.value], arrows: [] })}
          >
            <option disabled value="">
              Preview a shared position
            </option>
            {frames.map((_, i) => (
              <option key={i} value={i}>
                Position {i + 1}
              </option>
            ))}
          </select>
        )}
        {message && <p role="status">{message}</p>}
      </fieldset>
    </details>
  )
}
