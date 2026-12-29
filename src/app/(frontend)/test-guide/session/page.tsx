'use client'

import { useEffect, useState } from 'react'

type Step = { id: string; module: string; role: string; title: string; action: string; expected: string; evidencePrompt: string; route: string }
type Outcome = 'Pass' | 'Fail' | 'Blocked' | 'Partial'
type Result = { outcome: Outcome; evidence: string }
const storageKey = 'chess-guided-qa-v1'

function readSteps(html: string): Step[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const content = (el: Element, selector: string) => el.querySelector(selector)?.textContent?.trim() ?? ''
  return Array.from(doc.querySelectorAll('.step-card')).flatMap(card =>
    Array.from(card.querySelectorAll('.checklist-item')).map(item => ({
      id: item.id.replace('item-', ''),
      module: card.querySelector('.step-title')?.firstChild?.textContent?.trim() ?? '',
      role: item.getAttribute('data-role') ?? content(card, '.role-badge'),
      title: content(item, '.checklist-title'),
      action: item.id === 'item-1-4'
        ? 'Review the public registration handler and Users collection role controls for server-side enforcement.'
        : content(item, '.checklist-action').replace(/^Action:\s*/, ''),
      expected: content(item, '.checklist-expected').replace(/^Expected Result:\s*/, ''),
      evidencePrompt: content(item, '.checklist-evidence').replace(/^Evidence:\s*/, ''),
      route: item.getAttribute('data-route') ?? card.querySelector('.link-out-btn')?.getAttribute('href') ?? '/',
    })),
  )
}

export default function SessionPage() {
  const [steps, setSteps] = useState<Step[]>([])
  const [id, setId] = useState('')
  const [results, setResults] = useState<Record<string, Result>>({})
  const [outcome, setOutcome] = useState<Outcome>('Pass')
  const [evidence, setEvidence] = useState('')
  const [message, setMessage] = useState('Loading checklist…')

  useEffect(() => {
    let active = true
    async function load() {
      const response = await fetch('/test-guide/index.html')
      if (!response.ok) throw new Error('Could not load the walkthrough.')
      const list = readSteps(await response.text())
      if (!list.length) throw new Error('The walkthrough contains no checks.')
      if (!active) return
      const requested = new URLSearchParams(location.search).get('step')
      const saved: Record<string, Result> = {}
      let warning = ''
      try {
        const raw = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
        for (const step of list) {
          const entry = raw?.[step.id]
          if (entry && ['Pass', 'Fail', 'Blocked', 'Partial'].includes(entry.outcome) && typeof entry.evidence === 'string') saved[step.id] = entry
        }
      } catch { warning = 'Saved results could not be loaded.' }
      const first = list.find(step => step.id === requested) ?? list.find(step => !saved[step.id]) ?? list[0]
      setResults(saved)
      setSteps(list)
      setId(first.id)
      setEvidence(saved[first.id]?.evidence ?? '')
      setOutcome(saved[first.id]?.outcome ?? 'Pass')
      setMessage(warning)
    }
    load().catch((error: Error) => { if (active) setMessage(error.message) })
    return () => { active = false }
  }, [])

  const index = steps.findIndex(step => step.id === id)
  const step = steps[index]

  function select(next: Step, saved = results) {
    setId(next.id)
    setEvidence(saved[next.id]?.evidence ?? '')
    setOutcome(saved[next.id]?.outcome ?? 'Pass')
    history.replaceState(null, '', '?step=' + next.id)
    setMessage('')
  }

  function save() {
    if (!evidence.trim()) { setMessage('Enter an observation before saving.'); return }
    const updated = { ...results, [id]: { outcome, evidence: evidence.trim() } }
    try { localStorage.setItem(storageKey, JSON.stringify(updated)) }
    catch { setMessage('Browser storage is unavailable. Your observation is still in the form.'); return }
    setResults(updated)
    if (steps[index + 1]) select(steps[index + 1], updated)
    setMessage('Saved check ' + id + '.')
  }

  function download() {
    const payload = steps.map(s => ({ ...s, ...(results[s.id] ?? { outcome: 'Untested', evidence: '' }) }))
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'chess-walkthrough-results.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const control = 'rounded-md border border-border bg-background px-3 py-2'
  return <section className="mx-auto max-w-3xl space-y-5 px-5 pb-10 pt-24">
    <h1 className="text-3xl font-bold">Guided test session</h1>
    {step && <>
      <p>{Object.keys(results).length} of {steps.length} checks recorded</p>
      <label className="block">Choose a check
        <select className={control + ' block w-full'} value={id} onChange={e => select(steps.find(s => s.id === e.target.value)!)}>
          {steps.map(s => <option key={s.id} value={s.id}>{s.id} · {s.module} · {s.title} · {results[s.id]?.outcome ?? 'Untested'}</option>)}
        </select>
      </label>
      <article data-testid="active-check" data-check-id={id} className="space-y-3 rounded-lg border p-5">
        <p>{step.module} · {step.role}</p>
        <h2 className="text-xl font-semibold">{step.title}</h2>
        <p data-testid="check-action">{step.action}</p>
        <h3 className="font-semibold">Expected result</h3>
        <p data-testid="check-expected">{step.expected}</p>
        {step.evidencePrompt && <p><strong>Evidence to record</strong> {step.evidencePrompt}</p>}
        <a href={step.route} target="_blank" rel="noreferrer" className="inline-block underline">Open module in another tab</a>
      </article>
      <label className="block">Outcome <select aria-label="Outcome" className={control} value={outcome} onChange={e => setOutcome(e.target.value as Outcome)}>
        {['Pass', 'Fail', 'Partial', 'Blocked'].map(s => <option key={s}>{s}</option>)}
      </select></label>
      <label className="block">Observed result
        <textarea className={control + ' block w-full'} rows={3} value={evidence} onChange={e => setEvidence(e.target.value)} placeholder="Record what happened. Omit passwords and tokens." />
      </label>
      <div className="flex flex-wrap gap-3">
        <button className={control} onClick={save}>{index === steps.length - 1 ? 'Save final check' : 'Save and continue'}</button>
        <button className={control} onClick={download}>Download JSON report</button>
      </div>
    </>}
    <p role="status">{message}</p>
  </section>
}
