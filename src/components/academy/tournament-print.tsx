'use client'

import { Printer } from 'lucide-react'
import { useContext, useState, useSyncExternalStore } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { UnsavedScores } from './tournament-controls'
import { Button } from '@/components/ui/button'

export type TournamentSheet = {
  title: string
  columns: string[]
  rows: (string | number)[][]
}

const subscribe = () => () => {}

export function TournamentPrint({
  name,
  details,
  sheets,
}: {
  name: string
  details: string
  sheets: TournamentSheet[]
}) {
  const dirty = useContext(UnsavedScores)
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  const [selected, setSelected] = useState(0)
  const [printing, setPrinting] = useState(false)
  const sheet = sheets[selected] ?? sheets[0]
  if (!sheet) return null
  function print() {
    // Place the sheet outside both the coach and Payload admin layouts.
    flushSync(() => setPrinting(true))
    window.addEventListener('afterprint', () => setPrinting(false), { once: true })
    window.print()
  }
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      <label className="flex min-w-0 flex-1 flex-wrap items-center gap-3 font-semibold">
        Tournament sheets
        <select
          disabled={!ready}
          value={selected}
          onChange={(e) => setSelected(Number(e.target.value))}
          className="max-w-full rounded-lg border bg-background p-2 text-sm"
        >
          {sheets.map((s, i) => (
            <option key={s.title} value={i}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <Button type="button" variant="outline" onClick={print} disabled={dirty || !ready}>
        <Printer size={16} /> Print / Save PDF
      </Button>
      {dirty && (
        <p className="w-full text-sm" role="status">
          Save your scores before printing, publishing a round or announcing results.
        </p>
      )}
      {printing &&
        createPortal(
          <article id="academy-print-sheet">
            <style>{`
            #academy-print-sheet { display:none }
            @media print {
              @page { size: A4 portrait; margin: 15mm }
              body > :not(#academy-print-sheet) { display:none !important }
              html, body { background:white !important; overflow:visible !important; height:auto !important; display:block !important; margin:0 !important; padding:0 !important }
              #academy-print-sheet { display:block; color:#132f33; font:11pt/1.4 Arial,sans-serif; overflow-wrap:anywhere }
              #academy-print-sheet h1 { font:bold 22pt Arial; margin:0 0 3mm }
              #academy-print-sheet p { margin:0 0 6mm }
              #academy-print-sheet table { width:100%; border-collapse:collapse; font:inherit; color:inherit }
              #academy-print-sheet caption { text-align:left; font:bold 15pt Arial; padding-bottom:4mm }
              #academy-print-sheet tr { break-inside:avoid }
              #academy-print-sheet :is(th,td) { text-align:left; padding:3mm; border:1px solid #82979a }
              #academy-print-sheet :is(th,td):first-child { width:18mm }
              #academy-print-sheet :is(th,td):last-child { width:34mm }
            }
          `}</style>
            <h1>{name}</h1>
            <p>{details}</p>
            <table>
              <caption>{sheet.title}</caption>
              <thead>
                <tr>
                  {sheet.columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </article>,
          document.body,
        )}
    </section>
  )
}
