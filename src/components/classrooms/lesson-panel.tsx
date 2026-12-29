'use client'

import { useEffect, useState } from 'react'
import type { LessonState } from '@/lib/live-lesson'
import { Button } from '@/components/ui/button'
import ChessBoard from '@/components/chess/chess-board'
import { Input } from '@/components/ui/input'

type Props = {
  lesson: LessonState
  coach: boolean
  live: boolean
  busy: boolean
  preview: boolean
  move: string
  setMove: (value: string) => void
  send: (action: string, values?: Record<string, unknown>) => void
}

export function LessonPanel({ lesson, coach, live, busy, preview, move, setMove, send }: Props) {
  const [mode, setMode] = useState('both')
  const [kind, setKind] = useState('moves')
  const [prompt, setPrompt] = useState('')
  const [choices, setChoices] = useState('')
  const options = choices
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  const [note, setNote] = useState<string>()
  const [duration, setDuration] = useState('60')
  const [remaining, setRemaining] = useState(0)
  const round = lesson.round
  const running = Boolean(round && round.end > lesson.now && live)
  useEffect(() => {
    if (!running || !round) return
    const until = Date.now() + round.end - lesson.now
    const tick = () => setRemaining(Math.max(0, Math.ceil((until - Date.now()) / 1000)))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [running, round, lesson.now])
  const selectStyle = 'w-full min-w-0 rounded-lg border bg-background p-2'
  const answers = lesson.standings.filter((s) => s.answer)
  const totals = new Map<string, number>()
  for (const s of answers)
    if (s.answer) totals.set(s.answer.move, (totals.get(s.answer.move) || 0) + 1)
  const choicesNow =
    coach && kind === 'choice' ? options : coach || !running ? undefined : round?.choices
  const field = choicesNow ? (
    <select
      className={selectStyle}
      aria-label={coach ? 'Correct choice' : 'Your answer'}
      value={move}
      onChange={(e) => setMove(e.target.value)}
    >
      <option value="">Choose an answer</option>
      {choicesNow.map((x, i) => (
        <option key={i} value={x}>
          {x}
        </option>
      ))}
    </select>
  ) : (
    <Input
      aria-label={coach ? 'Best move' : 'Your move'}
      placeholder="e4 or e2e4"
      autoComplete="off"
      maxLength={coach ? 400 : 100}
      value={move}
      onChange={(e) => setMove(e.target.value)}
    />
  )
  const submit = (action: string, label: string) => (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        send(action, {
          move,
          ...(coach
            ? {
                prompt: prompt || (kind === 'guess' ? 'Guess the next move' : ''),
                choices: kind === 'choice' ? options : undefined,
              }
            : {}),
          seconds: Number(duration),
        })
      }}
    >
      {field}
      <Button disabled={busy || !move.trim()}>{label}</Button>
    </form>
  )

  return (
    <section
      className="mx-auto w-full max-w-[520px] space-y-3 rounded-xl border bg-muted/30 p-3 text-sm"
      aria-label="Class activity"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          {coach ? 'Class activity' : lesson.attended ? 'Attendance recorded' : 'Joining class…'}
        </strong>
        {coach ? (
          <span>{lesson.count} attended</span>
        ) : (
          <span>
            {lesson.points} points · Rank {lesson.rank ?? '–'} of {lesson.count}
          </span>
        )}
      </div>
      {!coach && live && lesson.attended && (
        <div className="flex flex-wrap gap-1">
          {['Raise hand', 'Repeat', 'Slower', 'Understood'].map((value) => (
            <Button
              key={value}
              size="sm"
              aria-pressed={lesson.signal === value}
              disabled={busy}
              variant={lesson.signal === value ? 'default' : 'outline'}
              onClick={() => send('signal', { value: lesson.signal === value ? '' : value })}
            >
              {value}
            </Button>
          ))}
        </div>
      )}
      {coach &&
        lesson.standings
          .filter((s) => s.signal)
          .map((s) => (
            <button
              className="block rounded-lg border border-teal-500 p-2"
              disabled={busy}
              key={s.id}
              onClick={() => send('dismiss', { student: s.id })}
            >
              {s.name} · {s.signal} · Dismiss
            </button>
          ))}
      {round && coach && (
        <div className="rounded-lg bg-background p-2">
          <p>
            {answers.length} submitted · {answers.filter((s) => s.answer?.correct).length} correct ·{' '}
            {
              lesson.standings.filter((s) => !s.answer && s.joined <= (round.started ?? Infinity))
                .length
            }{' '}
            waiting
          </p>
          <p className="break-words">{Array.from(totals, ([m, n]) => m + ' × ' + n).join(' · ')}</p>
          {lesson.standings.some((s) => s.joined > (round.started ?? Infinity)) && (
            <small>Late joins excluded from waiting count</small>
          )}
        </div>
      )}
      {running && round?.prompt && <p className="break-words font-semibold">{round.prompt}</p>}
      {running && round && (
        <div className="flex items-center justify-between gap-2 font-medium">
          <span>
            {round.choices
              ? 'Choose one'
              : (round.fen.split(' ')[1] === 'w' ? 'White' : 'Black') + ' to move'}{' '}
            · 10 points
          </span>
          <span
            role="timer"
            className="rounded bg-primary px-3 py-1 tabular-nums text-primary-foreground"
          >
            {remaining}s
          </span>
        </div>
      )}
      {coach && live && !running && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label>
              Control mode{' '}
              <select
                className="rounded border bg-background p-2"
                disabled={busy || !!lesson.control}
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="both">Both sides</option>
                <option value="once">One move</option>
                <option value="w">White only</option>
                <option value="b">Black only</option>
              </select>
            </label>
            <label>
              Give board to{' '}
              <select
                className="max-w-44 rounded border bg-background p-2"
                disabled={busy}
                value={lesson.control || ''}
                onChange={(e) => send('control', { mode, student: e.target.value })}
              >
                <option value="">Coach only</option>
                {lesson.standings.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            {lesson.control && (
              <Button variant="outline" disabled={busy} onClick={() => send('control')}>
                Take back board
              </Button>
            )}
          </div>
          {round && !round.choices && (
            <div className="space-y-2 rounded-lg border bg-background p-2">
              <p>Last solution · {round.solution}</p>
              {round.assigned !== undefined ? (
                <p>
                  Homework assigned to {round.assigned}{' '}
                  {round.assigned === 1 ? 'student' : 'students'}
                </p>
              ) : (
                <>
                  <p>
                    Students who missed or skipped this puzzle, including absentees, get 7 days.
                    Assign before the next puzzle.
                  </p>
                  <Button disabled={busy} variant="outline" onClick={() => send('homework')}>
                    Assign unfinished puzzle
                  </Button>
                </>
              )}
            </div>
          )}
          {preview ? (
            <p>Share the board before starting a puzzle.</p>
          ) : (
            <fieldset className="space-y-2">
              <legend className="font-medium">Ask the class</legend>
              <select
                aria-label="Question type"
                className={selectStyle}
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value)
                  setMove('')
                }}
              >
                <option value="moves">Best move or sequence</option>
                <option value="guess">Guess the next move</option>
                <option value="choice">Multiple choice</option>
              </select>
              <Input
                aria-label="Question"
                maxLength={180}
                placeholder={kind === 'choice' ? 'Enter the question' : 'Optional prompt'}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              {kind === 'choice' ? (
                <textarea
                  className={selectStyle}
                  aria-label="Choices"
                  maxLength={404}
                  placeholder="2–5 choices, one per line"
                  value={choices}
                  onChange={(e) => {
                    setChoices(e.target.value)
                    setMove('')
                  }}
                />
              ) : (
                <p>Use spaces for a line and | for alternatives. Example: e4 e5 | d4 d5</p>
              )}
              <label>
                Time limit{' '}
                <select
                  className="rounded border bg-background p-1"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                >
                  {[15, 30, 60, 120, 300].map((s) => (
                    <option key={s} value={s}>
                      {s < 60 ? s + ' seconds' : s / 60 + ' min'}
                    </option>
                  ))}
                </select>
              </label>
              <p>Enter the solution privately. Each student gets one try.</p>
              {submit('start', 'Start puzzle')}
            </fieldset>
          )}
        </>
      )}
      {coach && running && (
        <Button disabled={busy} onClick={() => send('finish')}>
          End puzzle
        </Button>
      )}
      {!coach && live && (
        <>
          {running && !round?.answer && (
            <>
              {!round?.choices && (
                <p>Tap two squares, drag or type a line with spaces. Submit once.</p>
              )}
              {submit('answer', 'Submit answer')}
            </>
          )}
          {round?.answer && (
            <p>
              {round.answer.correct ? 'Correct · +10 points' : 'Answer recorded · 0 points'} (
              {round.answer.move})
            </p>
          )}
          {!running && round && <p>Puzzle ended · Best move {round.solution}</p>}
          {!running && round?.review && (
            <p className="break-words">
              Class answers · {round.review.map((x) => x.move + ' × ' + x.count).join(' · ')}
            </p>
          )}
          {lesson.canMove && (lesson.mode === 'w' || lesson.mode === 'b') && (
            <p>
              Control limited to {lesson.mode === 'w' ? 'White' : 'Black'}. Wait for your side to
              move.
            </p>
          )}
          {lesson.canMove && (
            <>
              <p>You have board control. Drag a piece or enter a move.</p>
              {submit('play', 'Play move')}
            </>
          )}
        </>
      )}
      {coach && !running && (
        <details className="rounded-lg border p-2">
          <summary className="cursor-pointer font-medium">Class recap and homework</summary>
          <p>
            {lesson.count} attended · {lesson.questions} questions ·{' '}
            {lesson.standings.reduce((sum, s) => sum + s.points / 10, 0)} correct answers
          </p>
          {lesson.standings.map((s) => (
            <p key={s.id}>
              {s.name} · {s.points / 10}/{s.attempts || 0} correct{' '}
              {s.points / 10 < lesson.questions ? '· Review recommended' : ''}
            </p>
          ))}
          <textarea
            aria-label="Shared recap"
            className={selectStyle}
            value={note ?? lesson.recap ?? ''}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1200}
            placeholder="Notes for students and guardians"
          />
          <p>
            Publishes each attendee’s own results and missed questions. Update before ending class.
          </p>
          <Button
            disabled={busy}
            onClick={() => send('recap', { note: note ?? lesson.recap ?? '' })}
          >
            {lesson.recap === undefined ? 'Publish recap' : 'Update recap'}
          </Button>
          {lesson.recap !== undefined && <p role="status">Recap published</p>}
          <Button variant="outline" onClick={() => window.print()}>
            Print / PDF
          </Button>
        </details>
      )}
      {live && (coach || lesson.matches.length > 0) && (
        <details className="rounded-lg border p-2">
          <summary className="cursor-pointer font-medium">
            Pair practice · {lesson.matches.length} games
          </summary>
          {coach && (
            <>
              <p>Pairs attendees in join order. An extra student observes the main board.</p>
              <Button
                disabled={busy || (!lesson.matches.length && lesson.count < 2)}
                onClick={() => send('pair', { stop: !!lesson.matches.length })}
              >
                {lesson.matches.length ? 'Stop practice' : 'Pair students'}
              </Button>
            </>
          )}
          {lesson.matches.map((match) => (
            <details key={match.id} open={!coach || undefined}>
              <summary className="cursor-pointer py-2">
                {match.white} vs {match.black} · {match.result || 'Ply ' + match.ply}
              </summary>
              <ChessBoard
                position={match.fen}
                boardOrientation={match.side === 'b' ? 'black' : 'white'}
                allowDragging={false}
                className="max-w-[310px]"
              />
              {!coach && !match.result && (
                <form
                  className="flex gap-1"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const data = new FormData(e.currentTarget)
                    send('practice', { match: match.id, ply: match.ply, move: data.get('move') })
                    e.currentTarget.reset()
                  }}
                >
                  <Input
                    aria-label="Practice move"
                    name="move"
                    placeholder={match.side === 'w' ? 'You play White' : 'You play Black'}
                    required
                    maxLength={16}
                  />
                  <Button disabled={busy || match.fen.split(' ')[1] !== match.side}>
                    Play practice move
                  </Button>
                </form>
              )}
            </details>
          ))}
        </details>
      )}
      {coach && (
        <details open={running || undefined}>
          <summary className="cursor-pointer font-medium">Attendance and rankings</summary>
          <ol className="mt-2 max-h-52 space-y-1 overflow-auto">
            {lesson.standings.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-1 border-t py-1">
                <span>
                  #{s.rank} {s.name} ·{' '}
                  {new Date(s.joined).toLocaleTimeString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  IST
                </span>
                <span>
                  {s.answer && (s.answer.correct ? '✓ ' : '✗ ') + s.answer.move} · {s.points} pts
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  )
}
