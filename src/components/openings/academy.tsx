'use client'
import { useEffect, useMemo, useState } from 'react'
import { Chess, DEFAULT_POSITION } from 'chess.js'
import ChessBoard from '@/components/chess/chess-board'
import { PositionBuilder } from '@/components/homework/position-builder'
import {
  getPortalEntry,
  savePortalEntry,
  listPortalEntries,
  deletePortalEntry,
} from '@/lib/db/portal'
import { curriculum } from '@/lib/openings/courses'
import { catalog, matches, analyse } from '@/lib/openings/explore'
import { library, publish, recentGames, record } from '@/lib/openings/actions'
import {
  day,
  streak,
  position,
  key,
  parseChapter,
  blank,
  importPgn,
  exportPgn,
  assess,
  schedule,
  validateBook,
  type Score,
  type Book,
  type Move,
  type Line,
  type Library,
  type Chapter,
} from '@/lib/openings/study'
import { Trainer } from './trainer'
import './academy.css'

type Saved = { id: string; book: Book; notes: string; tag: string }
const courses = curriculum()
const colors: Record<string, string> = { G: '#059669', B: '#0284c7', Y: '#eab308', R: '#e11d48' }
const courseId = (i: number) => 'course-' + i
const empty: Library = { assignments: [], people: [], batches: [], scores: [] }
export function Academy({ userId, coach }: { userId: string; coach: boolean }) {
  const identity = useMemo(
    () => ({ owner: userId, portal: coach ? ('coach' as const) : ('student' as const) }),
    [userId, coach],
  )
  const [data, setData] = useState<Library>(empty),
    [local, cache] = useState<Score[]>([]),
    [saved, store] = useState<Saved[]>([])
  const [tab, show] = useState('Courses'),
    [notice, say] = useState(''),
    [busy, wait] = useState(false)
  const [rows, index] = useState<Line[]>([]),
    [q, search] = useState(''),
    [limit, more] = useState(30)
  const [book, setBook] = useState(courses[0]),
    [id, setId] = useState('course-0'),
    [chapter, select] = useState(0),
    [path, go] = useState<number[]>([])
  const [tag, label] = useState('Favourite'),
    [notes, privateNote] = useState(''),
    [trainer, train] = useState('')
  const [tap, pick] = useState(''),
    [mark, pen] = useState(''),
    [color, paint] = useState('G'),
    [flip, turn] = useState(false),
    [setup, edit] = useState(false),
    [input, enter] = useState('')
  const [target, assign] = useState(''),
    [due, date] = useState(day(Date.now() + 604800000)),
    [student, person] = useState('')
  const [report, reportSet] = useState<ReturnType<typeof analyse>>(),
    [filter, filterBy] = useState('')
  const scores = [...data.scores, ...local]
  const ch = book.chapters[chapter]
  const { game, node } = position(ch, path)
  const fen = game.fen()
  const names = useMemo(() => new Map(rows.map((r) => [r[3], r])), [rows])
  const current = names.get(key(fen))
  const score = scores.find((s) => s.study === id && s.chapter === chapter && s.student === userId)
  const assigned = data.assignments.some((a) => a.id === id)
  const dueCount = scores.filter((s) => s.due <= day()).length
  const streakDays = streak(scores.filter((s) => s.student === userId).flatMap((s) => s.days))
  const lines = useMemo(() => rows.filter((r) => matches(r, q)), [rows, q])
  const [dirty, change] = useState(false)
  async function readLocal() {
    const entries = await listPortalEntries(identity, 'preference')
      .filter((x) => x.key.startsWith('opening:book:'))
      .toArray()
    store(entries.sort((a, b) => b.savedAt - a.savedAt).map((x) => x.data as Saved))
  }
  async function refresh() {
    const info = await library(coach)
    setData(info)
  }
  useEffect(() => {
    void refresh().catch(() => say('Could not load assignments. Reconnect and refresh.'))
    void readLocal().catch(() => say('Browser storage unavailable.'))
    void getPortalEntry<Score[]>(identity, 'opening:scores').then((r) => cache(r?.data || []))
    void catalog()
      .then(index)
      .catch(() => say('Catalogue unavailable. You can still use the courses.'))
  }, [identity])
  function reset() {
    pick('')
    go([])
    enter('')
    pen('')
    train('')
    say('')
  }
  function open(b: Book, identifier: string, i = 0, mode = '') {
    const item = saved.find((s) => s.id === identifier)
    reset()
    setBook(b)
    setId(identifier)
    select(i)
    privateNote(item?.notes || '')
    label(item?.tag || 'Favourite')
    change(false)
    show('Study')
    train(mode)
  }
  function navigate(name: string) {
    if (dirty && !confirm('Leave this draft without saving?')) return
    reset()
    change(false)
    show(name)
    if (name === 'Assignments' || name === 'Progress') {
      void refresh().catch(() => say('Showing your last results. Reconnect to refresh.'))
    }
  }
  function mutate(fn: (b: Book, n: Move, c: Chapter) => void) {
    const b = structuredClone(book)
    const c = b.chapters[chapter]
    fn(b, position(c, path).node, c)
    setBook(b)
    change(true)
    if (!id.startsWith('draft-')) setId('draft-' + crypto.randomUUID())
  }
  function play(raw: string) {
    try {
      const g = new Chess(fen)
      const san = g.move(raw).san
      const i = node.next.findIndex((n) => n.san === san)
      if (i === -1) mutate((_, n) => n.next.push(blank(san)))
      go([...path, i === -1 ? node.next.length : i])
      say('')
      enter('')
      pick('')
      return true
    } catch {
      say('Illegal move. Try a move such as Nf3.')
      return false
    }
  }
  function click(s: string) {
    if (mark === 'Square' || (mark === 'Arrow' && tap)) {
      const token = color + (mark === 'Arrow' ? tap : '') + s
      mutate((_, n) => {
        const list = n.marks?.split(',').filter(Boolean) || []
        n.marks = (list.includes(token) ? list.filter((t) => t !== token) : [...list, token]).join(
          ',',
        )
      })
      pick('')
    } else if (tap) {
      play(tap + s)
      pick('')
    } else pick(s)
  }
  async function save(copy = false) {
    const identifier = !copy && id.startsWith('draft-') ? id : 'draft-' + crypto.randomUUID()
    try {
      await savePortalEntry(identity, 'opening:book:' + identifier, 'preference', {
        id: identifier,
        book,
        notes,
        tag,
      })
      setId(identifier)
      change(false)
      await readLocal()
      say('Saved on this device.')
    } catch {
      say('Unable to save. Export PGN to keep a copy.')
    }
  }
  async function complete(mode: string, side: string, moves: string[]) {
    if (assigned && !coach) {
      const result = await record(id, chapter, side, moves, mode)
      setData((d) => ({
        ...d,
        scores: [result, ...d.scores.filter((s) => s.study !== id || s.chapter !== chapter)],
      }))
    } else {
      const result = {
        student: userId,
        study: id,
        chapter,
        mode,
        ...schedule(score, assess(ch, side, moves)),
      }
      const items = [result, ...local.filter((s) => s.study !== id || s.chapter !== chapter)]
      await savePortalEntry(identity, 'opening:scores', 'preference', items)
      cache(items)
    }
  }
  async function send() {
    const students = target.startsWith('batch:')
      ? data.batches.find((b) => b.id === target.slice(6))?.students
      : [target]
    if (!students?.length || !target) {
      say('Choose a student or a non-empty batch.')
      return
    }
    wait(true)
    try {
      validateBook(book)
      await publish(book, students, due)
      change(false)
      say('Assigned to ' + students.length + ' student(s).')
      await refresh()
    } catch (e) {
      say(e instanceof Error ? e.message : 'Unable to publish.')
    } finally {
      wait(false)
    }
  }
  async function review() {
    wait(true)
    say('')
    reportSet(undefined)
    try {
      const studentId = coach ? student : userId
      const games = await recentGames(coach, studentId)
      const books = data.assignments
        .filter((a) => a.students.includes(studentId))
        .map((a) => a.book)
      reportSet(analyse(games, rows, books))
    } catch {
      say('Unable to read games. Check your roster and try again.')
    } finally {
      wait(false)
    }
  }
  function lesson(b: Book, identifier: string, i: number) {
    const s = scores.find((r) => r.study === identifier && r.student === userId && r.chapter === i)
    return (
      <button key={i} onClick={() => open(b, identifier, i)}>
        {i + 1}. {b.chapters[i].title}{' '}
        {s && ' · ' + Math.round((100 * s.correct) / s.attempts) + '%'}
      </button>
    )
  }
  function newBook() {
    open(
      { title: 'My opening study', chapters: [parseChapter('Chapter 1', '')] },
      'draft-' + crypto.randomUUID(),
    )
  }
  function upload(file?: File) {
    if (!file) return
    if (file.size > 300000) {
      say('Use a PGN smaller than 300 KB.')
      return
    }
    void file
      .text()
      .then((raw) => {
        const b = { title: file.name.replace(/\.pgn$/i, ''), chapters: importPgn(raw) }
        validateBook(b)
        open(b, 'draft-' + crypto.randomUUID())
        change(true)
      })
      .catch(() =>
        say('Check the PGN moves and variations. Use up to 60 chapters and 1,500 positions.'),
      )
  }
  const markings = trainer
    ? []
    : ch.root === node
      ? node.marks?.split(',') || []
      : node.marks?.split(',') || []
  const squares = Object.fromEntries(
    markings
      .filter((m) => m.length === 3)
      .map((m) => [m.slice(1), { backgroundColor: colors[m[0]] + '88' }]),
  )
  if (tap) squares[tap] = { backgroundColor: '#2dd4bf99' }
  const tabs = ['Courses', 'Explorer', 'My library', 'Assignments', 'Progress', 'Game review']
  const byStudent = useMemo(() => {
    const groups = new Map<string, Score[]>()
    for (const score of data.scores) {
      const list = groups.get(score.student) || []
      list.push(score)
      groups.set(score.student, list)
    }
    return groups
  }, [data.scores])
  const totals = data.scores.reduce(
    (a, r) => ({ correct: a.correct + r.correct, attempts: a.attempts + r.attempts }),
    { correct: 0, attempts: 0 },
  )
  return (
    <div className="oa academy-room">
      <header>
        <div>
          <small>
            {coach ? 'COACH WORKSPACE' : 'STUDENT WORKSPACE'} ·{' '}
            {rows.length.toLocaleString('en-IN')} OPENING LINES
          </small>
          <h1>Opening academy</h1>
          <p>
            {coach
              ? 'Build a study, teach it live or set homework.'
              : streakDays + ' day streak · ' + dueCount + ' chapters due for review'}
          </p>
        </div>
        <button
          onClick={() => {
            if (!dirty || confirm('Start a new study without saving?')) newBook()
          }}
        >
          ＋ New study
        </button>
      </header>
      <nav>
        {tabs.map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => navigate(t)}>
            {t}
          </button>
        ))}
      </nav>
      {notice && (
        <p className="oa-note" role="status">
          {notice}
        </p>
      )}
      {tab === 'Courses' && (
        <>
          <div className="oa-row">
            <h2>Ready to teach</h2>
            <span>5 courses · 33 chapters</span>
          </div>
          <div className="oa-cards">
            {courses.map((b, i) => (
              <section className="oa-card" key={b.title}>
                <small>
                  0{i + 1} / {b.title.split(' · ')[0]}
                </small>
                <h2>{b.title.split(' · ')[1]}</h2>
                <p>{b.chapters[0].root.note}</p>
                <button className="oa-main" onClick={() => open(b, courseId(i))}>
                  Open course
                </button>
                <details>
                  <summary>{b.chapters.length} chapters</summary>
                  {b.chapters.map((_, j) => lesson(b, courseId(i), j))}
                </details>
              </section>
            ))}
          </div>
        </>
      )}
      {tab === 'Explorer' && (
        <section className="oa-card">
          <h2>Opening explorer</h2>
          <input
            type="search"
            aria-label="Search openings"
            placeholder="Italian Game, B90 or e4 c5"
            value={q}
            onChange={(e) => {
              search(e.target.value)
              more(30)
            }}
          />
          <div className="oa-row">
            {['Italian', 'Sicilian', 'London', 'Gambit', 'Trap', 'Indian', 'French'].map((n) => (
              <button key={n} onClick={() => search(n)}>
                {n}
              </button>
            ))}
          </div>
          <p>
            {lines.length} lines ·{' '}
            <a
              target="_blank"
              rel="noreferrer"
              href="https://github.com/lichess-org/chess-openings"
            >
              Lichess openings · CC0
            </a>
          </p>
          {lines.slice(0, limit).map((r) => (
            <button
              key={r[2]}
              className="oa-result"
              onClick={() =>
                open({ title: r[1], chapters: [parseChapter(r[1], r[2])] }, 'line-' + r[2])
              }
            >
              <strong>
                {r[0]} · {r[1]}
              </strong>
              <span>{r[2]}</span>
            </button>
          ))}
          {limit < lines.length && <button onClick={() => more(limit + 30)}>More lines</button>}
        </section>
      )}
      {tab === 'My library' && (
        <section className="oa-card">
          <h2>Studies on this device</h2>
          <label>
            Import games and variations
            <input type="file" accept=".pgn,.txt" onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          <p>Export a PGN before clearing browser data. Private notes stay on this device.</p>
          <select
            aria-label="Filter repertoire"
            value={filter}
            onChange={(e) => filterBy(e.target.value)}
          >
            {['', 'Favourite', 'White', 'Black', 'Draft'].map((t) => (
              <option value={t} key={t}>
                {t || 'All studies'}
              </option>
            ))}
          </select>
          {saved
            .filter((s) => !filter || s.tag === filter)
            .map((s) => (
              <div className="oa-row" key={s.id}>
                <button onClick={() => open(s.book, s.id)}>
                  {s.tag} · {s.book.title}
                </button>
                <button
                  onClick={async () => {
                    if (confirm('Remove this local copy?')) {
                      await deletePortalEntry(identity, 'opening:book:' + s.id)
                      await readLocal()
                    }
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
        </section>
      )}
      {tab === 'Assignments' && (
        <section className="oa-card">
          <div className="oa-row">
            <h2>Assigned studies</h2>
            <button onClick={() => refresh().catch(() => say('Please reconnect.'))}>Refresh</button>
          </div>
          {!data.assignments.length && (
            <p>
              {coach
                ? 'Open a course and select a batch or student to assign it.'
                : 'Your coach has not assigned any studies yet.'}
            </p>
          )}
          {data.assignments.map((a) => {
            const finished = data.scores.filter((r) => r.study === a.id)
            const total = a.students.length * a.book.chapters.length
            const next = a.book.chapters.findIndex((_, i) => !finished.some((r) => r.chapter === i))
            return (
              <details key={a.id} className="oa-assignment">
                <summary>
                  {a.book.title} · Due {a.due}{' '}
                  {coach ? ' · ' + a.students.length + ' students' : ''}
                  <span className="oa-meter">
                    <progress
                      aria-label="Chapters completed"
                      value={finished.length}
                      max={total || 1}
                    />
                    {finished.length}/{total} complete
                  </span>
                </summary>
                {!coach && next >= 0 && (
                  <button className="oa-main" onClick={() => open(a.book, a.id, next)}>
                    {finished.length ? 'Continue' : 'Begin'} · {a.book.chapters[next].title}
                  </button>
                )}
                {a.book.chapters.map((_, j) => lesson(a.book, a.id, j))}
              </details>
            )
          })}
        </section>
      )}
      {tab === 'Progress' && (
        <section className="oa-card">
          <div className="oa-row">
            <h2>Chapter progress</h2>
            <button onClick={() => refresh().catch(() => say('Please reconnect.'))}>Refresh</button>
          </div>
          <div className="oa-metrics">
            <div>
              Assigned studies<strong>{data.assignments.length}</strong>
            </div>
            <div>
              Chapters completed<strong>{data.scores.length}</strong>
            </div>
            <div>
              Move accuracy
              <strong>
                {totals.attempts ? Math.round((100 * totals.correct) / totals.attempts) + '%' : '—'}
              </strong>
            </div>
          </div>
          <p>Latest results for assigned studies · Dates in India time</p>
          {data.assignments.map((a) =>
            a.students.map((s) => {
              const studentScores = byStudent.get(s) || []
              const results = studentScores.filter((r) => r.study === a.id)
              const completed = results.length === a.book.chapters.length
              return (
                <details key={a.id + s}>
                  <summary>
                    {coach && data.people.find((p) => p.id === s)?.name + ' · '}
                    {a.book.title} · {results.length}/{a.book.chapters.length}{' '}
                    {completed ? 'complete' : day() > a.due ? 'overdue' : 'in progress'} ·{' '}
                    {streak(studentScores.flatMap((r) => r.days))} day streak
                  </summary>
                  {a.book.chapters.map((c, i) => {
                    const r = results.find((x) => x.chapter === i)
                    return (
                      <button
                        key={i}
                        onClick={() =>
                          open(a.book, a.id, i, coach ? '' : r ? 'Review' : 'Practice')
                        }
                      >
                        {c.title} ·{' '}
                        {r
                          ? r.mode +
                            ' ' +
                            r.correct +
                            '/' +
                            r.attempts +
                            ' · Review ' +
                            (r.due <= day() ? 'now' : r.due)
                          : 'Not started'}
                      </button>
                    )
                  })}
                </details>
              )
            }),
          )}
          {local.map((r) => {
            const b =
              courses.find((_, i) => courseId(i) === r.study) ||
              saved.find((s) => s.id === r.study)?.book
            const line = rows.find((row) => 'line-' + row[2] === r.study)
            const item =
              b ||
              (line ? { title: line[1], chapters: [parseChapter(line[1], line[2])] } : undefined)
            return item?.chapters[r.chapter] ? (
              <button
                key={r.study + r.chapter}
                onClick={() => open(item, r.study, r.chapter, 'Review')}
              >
                {item.chapters[r.chapter].title} · {r.correct}/{r.attempts} · Review{' '}
                {r.due <= day() ? 'now' : r.due}
              </button>
            ) : null
          })}
        </section>
      )}
      {tab === 'Game review' && (
        <section className="oa-card">
          <h2>Repertoire check</h2>
          <p>
            Compare the first 15 moves of up to 40 recent synced games per platform with assigned
            studies. A different move is not necessarily a mistake.
          </p>
          {coach && (
            <select
              aria-label="Review student"
              value={student}
              onChange={(e) => {
                person(e.target.value)
                reportSet(undefined)
              }}
            >
              <option value="">Choose student</option>
              {data.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <button disabled={busy || !rows.length || (coach && !student)} onClick={review}>
            Analyse synced games
          </button>
          {report && (
            <>
              {!report.stats.length && (
                <p>No matching standard games yet. Sync a Lichess or Chess.com account first.</p>
              )}
              {report.stats.map(([name, s]) => (
                <p key={name}>
                  <strong>{name}</strong> · {s.count} games · {Math.round((100 * s.wins) / s.count)}
                  % wins ·{' '}
                  {s.compared
                    ? s.match + '/' + s.compared + ' repertoire moves'
                    : 'No assigned line'}
                </p>
              ))}
              {report.gaps.map((g, i) => (
                <div className="oa-row" key={i}>
                  <span>
                    {g.name} · Played {g.played} × {g.count} · Study {g.choices.join(' / ')}
                  </span>
                  <button
                    onClick={() => {
                      const root = blank()
                      root.next = g.choices.map(blank)
                      root.note = 'Compare ' + g.played + ' with your repertoire.'
                      open(
                        {
                          title: 'Review · ' + g.name,
                          chapters: [{ title: 'Find a repertoire move', fen: g.fen, root }],
                        },
                        'draft-' + crypto.randomUUID(),
                      )
                      assign(student)
                    }}
                  >
                    {coach ? 'Create homework' : 'Practise position'}
                  </button>
                </div>
              ))}
            </>
          )}
        </section>
      )}
      {tab === 'Study' &&
        (trainer ? (
          <Trainer
            ch={trainer === 'Engine' ? { ...ch, fen } : ch}
            initial={trainer}
            score={score}
            done={() => train('')}
            save={complete}
          />
        ) : (
          <>
            <div className="oa-row">
              <h2>{book.title}</h2>
              <span>{dirty ? 'Unsaved draft' : assigned ? 'Assigned study' : 'Study'}</span>
            </div>
            <div className="oa-grid">
              <section className="oa-board">
                <ChessBoard
                  position={fen}
                  boardOrientation={flip ? 'black' : 'white'}
                  squareStyles={squares}
                  arrows={markings
                    .filter((m) => m.length === 5)
                    .map((m) => ({
                      startSquare: m.slice(1, 3),
                      endSquare: m.slice(3),
                      color: colors[m[0]],
                    }))}
                  allowDragging={!mark}
                  onSquareClick={click}
                  onPieceDrop={({ sourceSquare, targetSquare }) =>
                    Boolean(targetSquare && play(sourceSquare + targetSquare))
                  }
                />
                <div className="oa-row">
                  <button disabled={!path.length} onClick={() => go([])}>
                    Start
                  </button>
                  <button disabled={!path.length} onClick={() => go(path.slice(0, -1))}>
                    ← Back
                  </button>
                  <button
                    className="oa-main"
                    disabled={!node.next.length}
                    onClick={() => go([...path, 0])}
                  >
                    Next →
                  </button>
                  <button onClick={() => turn(!flip)}>Flip</button>
                </div>
                <p>
                  {current
                    ? current[0] + ' · ' + current[1]
                    : game.turn() === 'w'
                      ? 'White to move'
                      : 'Black to move'}
                </p>
                <p>{game.history().join(' ')}</p>
              </section>
              <section className="oa-card">
                <label>
                  Chapter
                  <select
                    value={chapter}
                    onChange={(e) => {
                      reset()
                      select(+e.target.value)
                    }}
                  >
                    {book.chapters.map((c, i) => (
                      <option key={i} value={i}>
                        {i + 1}. {c.title}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="oa-note">
                  {node.note ||
                    ch.root.note ||
                    'Step through the line or play a move to add a variation.'}
                </p>
                {ch.video &&
                  /^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)/.test(ch.video) && (
                    <a href={ch.video} target="_blank" rel="noreferrer">
                      Watch explanation ↗
                    </a>
                  )}
                <div className="oa-row">
                  {node.next.map((n, i) => (
                    <button key={i} onClick={() => go([...path, i])}>
                      {n.san}
                    </button>
                  ))}
                </div>
                <div className="oa-row">
                  <button
                    disabled={!ch.root.next.length}
                    className="oa-main"
                    onClick={() => train('Practice')}
                  >
                    Practise
                  </button>
                  <button disabled={!ch.root.next.length} onClick={() => train('Test')}>
                    Test
                  </button>
                  <button onClick={() => train('Engine')}>Play from here</button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    play(input.trim())
                  }}
                >
                  <input
                    aria-label="Add move"
                    value={input}
                    placeholder="Move, e.g. e4"
                    onChange={(e) => enter(e.target.value)}
                  />
                  <button>Add move</button>
                </form>
                <details>
                  <summary>Explore continuations</summary>
                  {Array.from(
                    new Set(
                      rows
                        .filter((r) =>
                          r[2].startsWith(game.history().join(' ') + (path.length ? ' ' : '')),
                        )
                        .map((r) => r[2].split(' ')[path.length]),
                    ),
                  )
                    .filter(Boolean)
                    .map((s) => (
                      <button key={s} onClick={() => play(s)}>
                        {s}
                      </button>
                    ))}
                </details>
                <details>
                  <summary>Edit study</summary>
                  <label>
                    Study title
                    <input
                      value={book.title}
                      onChange={(e) => mutate((b) => (b.title = e.target.value))}
                    />
                  </label>
                  <label>
                    Chapter name
                    <input
                      value={ch.title}
                      onChange={(e) => mutate((_, n, c) => (c.title = e.target.value))}
                    />
                  </label>
                  <label>
                    Explanation here
                    <textarea
                      value={node.note || ''}
                      onChange={(e) => mutate((_, n) => (n.note = e.target.value))}
                    />
                  </label>
                  <label>
                    Hint
                    <input
                      value={node.hint || ''}
                      onChange={(e) => mutate((_, n) => (n.hint = e.target.value))}
                    />
                  </label>
                  <label>
                    Chapter video URL
                    <input
                      value={ch.video || ''}
                      onChange={(e) => mutate((_, n, c) => (c.video = e.target.value))}
                    />
                  </label>
                  <div className="oa-row">
                    {['!', '!!', '?!', '?', '??'].map((t) => (
                      <button
                        key={t}
                        onClick={() => mutate((_, n) => (n.note = t + ' ' + (n.note || '')))}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <label>
                    Board tool
                    <select
                      value={mark}
                      onChange={(e) => {
                        pen(e.target.value)
                        pick('')
                      }}
                    >
                      <option value="">Move</option>
                      <option>Arrow</option>
                      <option>Square</option>
                    </select>
                  </label>
                  <select
                    aria-label="Mark colour"
                    value={color}
                    onChange={(e) => paint(e.target.value)}
                  >
                    <option value="G">Green</option>
                    <option value="B">Blue</option>
                    <option value="R">Red</option>
                    <option value="Y">Yellow</option>
                  </select>
                  <button onClick={() => mutate((_, n) => (n.marks = ''))}>Clear markings</button>
                  <button
                    disabled={!path.length}
                    onClick={() => {
                      mutate((b, n, c) =>
                        position(c, path.slice(0, -1)).node.next.splice(path.at(-1)!, 1),
                      )
                      go(path.slice(0, -1))
                    }}
                  >
                    Remove variation
                  </button>
                  <button
                    onClick={() => {
                      mutate((b) =>
                        b.chapters.push(parseChapter('Chapter ' + (b.chapters.length + 1), '')),
                      )
                      select(book.chapters.length)
                      reset()
                    }}
                  >
                    Add chapter
                  </button>
                  <button
                    disabled={book.chapters.length < 2}
                    onClick={() => {
                      mutate((b) => b.chapters.splice(chapter, 1))
                      select(0)
                      reset()
                    }}
                  >
                    Remove chapter
                  </button>
                  <button onClick={() => edit(true)}>Set up position</button>
                </details>
                {setup && (
                  <PositionBuilder
                    close={() => edit(false)}
                    apply={(start) => {
                      mutate((_, n, c) => {
                        c.fen = start
                        c.root = blank()
                      })
                      edit(false)
                      reset()
                    }}
                  />
                )}
                <label>
                  Save to
                  <select value={tag} onChange={(e) => label(e.target.value)}>
                    {['Favourite', 'White', 'Black', 'Draft'].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                {coach && (
                  <label>
                    Private coach notes
                    <textarea
                      value={notes}
                      onChange={(e) => {
                        privateNote(e.target.value)
                        change(true)
                      }}
                    />
                  </label>
                )}
                <div className="oa-row">
                  <button onClick={() => save()}>Save on device</button>
                  <button onClick={() => save(true)}>Duplicate</button>
                  <button
                    onClick={() => {
                      const link = document.createElement('a')
                      link.href = URL.createObjectURL(
                        new Blob([book.chapters.map(exportPgn).join('\n\n')], {
                          type: 'application/x-chess-pgn',
                        }),
                      )
                      link.download = book.title + '.pgn'
                      link.click()
                      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
                    }}
                  >
                    Export PGN
                  </button>
                </div>
                {coach && (
                  <>
                    <button
                      onClick={async () => {
                        await savePortalEntry(identity, 'opening:live', 'preference', { ch, path })
                        say(
                          'Prepared. In your classroom open Opening academy → Load prepared chapter.',
                        )
                      }}
                    >
                      Teach live
                    </button>
                    <a href="/coach/classrooms" target="_blank" rel="noopener">
                      Open live classrooms ↗
                    </a>
                    <label>
                      Assign to
                      <select value={target} onChange={(e) => assign(e.target.value)}>
                        <option value="">Choose student or batch</option>
                        {data.batches.map((b) => (
                          <option key={b.id} value={'batch:' + b.id}>
                            Batch · {b.name} ({b.students.length})
                          </option>
                        ))}
                        {data.people.map((p) => (
                          <option value={p.id} key={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Due date
                      <input
                        type="date"
                        min={day()}
                        value={due}
                        onChange={(e) => date(e.target.value)}
                      />
                    </label>
                    <button className="oa-main" disabled={busy} onClick={send}>
                      Assign study
                    </button>
                  </>
                )}
              </section>
            </div>
          </>
        ))}
    </div>
  )
}
