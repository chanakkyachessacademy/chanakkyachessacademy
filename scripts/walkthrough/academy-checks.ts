import { expect as playwrightExpect } from '@playwright/test'
import { Chess, DEFAULT_POSITION } from 'chess.js'
import type { Page } from 'playwright'
import { academySamples as sample } from './academy-fixtures'
import { base, blocked, button, MissingFixture, pass, verify, type Check, type Run } from './context'

const headers = { Origin: base }
const expect = playwrightExpect.configure({ timeout: 15000 })
const board = (page: Page) => page.getByTestId('chessboard')
const square = (page: Page, name: string) => board(page).locator(`[data-square="${name}"]`)
const readyBoard = (page: Page) => expect(board(page)).toHaveAttribute('data-ready', 'true', { timeout: 30000 })

function disposable(check: Check): Check {
  return (r) => r.fixtures.has('DISPOSABLE_DATA') ? check(r) : Promise.resolve(blocked('Requires disposable academy sample data.'))
}

type Event = { id: string; slug: string; players?: { playerName: string }[]; competitionRounds?: unknown[] }

async function tournament(r: Run, label: string, data: object) {
  const admin = await r.page('admin')
  const name = `Walkthrough ${label} ${r.name.slice(-65)}`
  const list = await admin.request.get('/api/tournaments', { headers, params: { 'where[name][equals]': name, depth: 0 } })
  verify(list.ok(), 'Could not load the sample event.')
  const { docs } = await list.json() as { docs: Event[] }
  verify(docs.length <= 1, 'More than one event matches this fixture name.')
  if (docs[0]) return docs[0]
  const response = await admin.request.post('/api/tournaments', {
    headers, data: { name, category: 'student_tournament', location: sample.branch, ...data },
  })
  verify(response.ok(), 'Could not create the sample event.')
  return (await response.json() as { doc: Event }).doc
}

export const tournamentResultCorrection = disposable(async (r) => {
  const event = await tournament(r, 'Result correction', {
    pairingFormat: 'round-robin', players: [{ playerName: 'QA Correction One', rating: 1800 },
      { playerName: 'QA Correction Two', rating: 1700 }],
  })
  const manage = '/coach/tournaments/' + event.slug
  const results = '/tournaments/' + event.slug
  const coach = await r.visit(manage, 'coach')
  const boardResult = coach.getByRole('combobox', { name: 'Board 1 result' })
  if (!event.competitionRounds?.length) await button(coach, 'Publish round').click()
  await expect(coach.getByRole('heading', { name: 'Round 1 results' })).toBeVisible()
  const game = await boardResult.locator('..').locator('span').innerText()
  const [white, black] = game.replace(/^Board 1\s*·\s*White\s*/, '').split(/\s*·\s*Black\s+/)
  verify(white && black, 'Could not identify both paired players.')
  const original = await boardResult.inputValue() === '1-0' ? '0-1' : '1-0'
  const corrected = original === '1-0' ? '0-1' : '1-0'

  for (const result of [original, corrected]) {
    await boardResult.selectOption(result)
    const save = coach.waitForResponse(response => response.request().method() === 'POST' && new URL(response.url()).pathname === manage)
    await button(coach, 'Save results').click()
    verify((await save).ok(), 'The result submission failed.')
    await r.visit(manage, 'coach')
    await expect(boardResult).toHaveValue(result)
    const guest = await r.visit(results)
    await expect(guest.getByText(`${white} vs ${black} · ${result}`, { exact: true })).toBeVisible()
    await expect(guest.getByText(`${white} · ${result === '1-0' ? 1 : 0} pts`, { exact: true })).toBeVisible()
    await expect(guest.getByText(`${black} · ${result === '0-1' ? 1 : 0} pts`, { exact: true })).toBeVisible()
  }
  return pass(`Coach published round 1 and corrected board 1 from ${original} to ${corrected}. The result persisted after reload and the public standings transferred the point to the other player.`)
})

export const academyChecks: Record<string, Check> = {
  '17-1': async (r) => {
    const p = await r.visit('/play')
    await expect(p.getByRole('link', { name: 'Play against Stockfish' })).toHaveAttribute('href', '/play/computer')
    await r.visit('/play/computer')
    await readyBoard(p)
    const levels = p.getByLabel('Stockfish level')
    await expect(levels.locator('option')).toHaveCount(20)
    await levels.selectOption('20')
    await p.getByLabel('Play as').selectOption('black')
    await button(p, 'Start game').click()
    await expect(board(p)).toHaveAttribute('data-orientation', 'black')
    await expect(board(p)).toHaveAttribute('data-position', / b /, { timeout: 25000 })
    const opening = new Chess(await board(p).getAttribute('data-position') ?? '')
    verify(opening.turn() === 'b', 'The engine did not return a legal opening position.')
    await p.getByLabel('Play as').selectOption('white')
    await button(p, 'New game').click()
    await expect(board(p)).toHaveAttribute('data-position', DEFAULT_POSITION)
    await square(p, 'e2').click()
    await square(p, 'e4').click()
    await expect(board(p)).toHaveAttribute('data-position', / w .* 2$/, { timeout: 25000 })
    return pass('Stockfish made a legal opening as White. A new game reset the board, accepted e2–e4 as White, and replied as Black.')
  },
  '17-2': disposable(async (r) => {
    const p = await r.visit('/games/external', 'student')
    const username = p.getByLabel('Public username')
    for (const [provider, name] of [['chess-com', 'Hikaru'], ['lichess', 'DrNykterstein']]) {
      await expect(username).toBeEnabled({ timeout: 35000 })
      await p.getByLabel('Provider').selectOption(provider)
      await username.fill(name)
      await button(p, 'Save profile').click()
      await expect(p.getByText('Profile saved.', { exact: true })).toBeVisible()
      const request = p.waitForResponse(response => new URL(response.url()).pathname === '/api/games/external', { timeout: 35000 })
      await button(p, 'Load games').click()
      const response = await request
      if ([429, 502, 503].includes(response.status())) return blocked(`The live ${provider} provider returned HTTP ${response.status()}.`)
      verify(response.ok(), `${provider} game lookup did not succeed.`)
      const { games } = await response.json() as { games: { title: string }[] }
      verify(games.length > 0, `${provider} returned no completed standard games.`)
      await p.getByRole('button', { name: new RegExp('^' + games[0].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click()
      await readyBoard(p)
      await expect(button(p, 'Next move')).toBeEnabled()
      const before = await board(p).getAttribute('data-position')
      await button(p, 'Next move').click()
      await expect(board(p)).not.toHaveAttribute('data-position', before!)
    }
    await r.visit('/games/external', 'student')
    await expect(username).toHaveValue('hikaru')
    return pass('Both live providers returned completed games. Each first game replayed on the board, and the saved Chess.com profile survived navigation.')
  }),
  '17-3': disposable(async (r) => {
    const p = await r.visit('/quizzes', 'student')
    const link = p.getByRole('link', { name: new RegExp(sample.quiz) })
    if (!(await link.count())) throw new MissingFixture('Seed the walkthrough fundamentals quiz first.')
    const path = (await link.getAttribute('href'))!
    await r.visit(path, 'student')
    const score = p.getByText('You scored 2 out of 2.', { exact: true })
    if (!(await score.count())) {
      for (const [question, answer] of [[/piece moves in an L shape/, 'Knight'], [/piece can castle/, 'Rook']] as const) {
        const option = p.getByRole('group', { name: question }).getByRole('radio', { name: answer, exact: true })
        await option.press('Space')
        await expect(option).toBeChecked()
      }
      await button(p, 'Submit quiz').click()
    }
    await expect(score).toBeVisible()
    await r.visit(path, 'student')
    await expect(score).toBeVisible()
    const id = path.split('/').at(-1)
    const quiz = await p.request.get(`/api/quizzes/${id}`, { headers })
    verify(quiz.ok() && (await quiz.json()).questions.every((q: object) => !('answer' in q)), 'The public quiz response exposed an answer key.')
    const outsider = await r.page('free')
    const denied = await outsider.request.get(`/api/quizzes/${id}`, { headers })
    verify([403, 404].includes(denied.status()), 'An unassigned student could read the quiz.')
    return pass('Knight and Rook scored 2/2, the score persisted, the answer key stayed hidden, and an unassigned student was denied.')
  }),
  '17-4': disposable(async (r) => {
    const coach = await r.visit('/coach/classrooms', 'coach')
    const room = coach.getByRole('listitem')
      .filter({ has: coach.getByRole('heading', { name: sample.classroom, exact: true }) })
      .getByRole('link', { name: /^(Join Live Room|Open Classroom|Enter Room)$/ })
    await expect(room).toBeVisible()
    const path = (await room.getAttribute('href'))!
    const classroom = path.split('/').at(-1)
    const admin = await r.page('admin')
    const initial = await admin.request.patch('/api/classrooms?where[id][equals]=' + classroom, {
      headers,
      data: { active: false, videoUrl: 'https://example.invalid/preparation' },
    })
    verify(initial.ok(), 'Could not prepare the classroom for the admin save check.')
    await r.visit('/admin/collections/classrooms/' + classroom, 'admin')
    await admin.getByLabel('Video Url').fill(sample.meeting)
    await admin.getByLabel('Active', { exact: true }).check()
    const saved = admin.waitForResponse((response) =>
      response.request().method() === 'PATCH' &&
      new URL(response.url()).pathname === '/api/classrooms/' + classroom,
    )
    await button(admin, 'Save').click()
    const savedResponse = await saved
    verify(savedResponse.ok(), 'Could not save the classroom through the admin editor.')
    const { doc } = await savedResponse.json()
    verify(doc?.active === true && doc.videoUrl === sample.meeting, 'The admin save did not persist Active and Video URL.')

    await r.visit(path, 'coach')
    const student = await r.visit('/dashboard/classrooms/' + classroom, 'student')
    await expect(coach.getByRole('link', { name: 'Open video meeting' })).toHaveAttribute('href', sample.meeting)
    await expect(student.getByRole('link', { name: 'Open video meeting' })).toHaveAttribute('href', sample.meeting)
    await expect(button(student, 'Share board')).toHaveCount(0)
    await coach.getByLabel('Position FEN').fill(sample.position)
    await button(coach, 'Load position').click()
    const clear = button(coach, 'Clear arrows')
    if (await clear.isEnabled()) await clear.click()
    const draw = button(coach, 'Draw arrows')
    if (await draw.getAttribute('aria-pressed') !== 'true') await draw.click()
    await expect(button(coach, 'Draw arrows')).toHaveAttribute('aria-pressed','true')
    await square(coach, 'a1').click()
    await expect(coach.getByText('Now choose the arrow’s end square.')).toBeVisible()
    await square(coach, 'a8').click()
    await expect(coach.getByText('Choose the arrow’s start square.')).toBeVisible()
    await button(coach, 'Share board').click()
    await expect(coach.getByText('Board shared.', { exact: true })).toBeVisible()
    await student.bringToFront()
    await expect(board(student)).toHaveAttribute('data-position', sample.position)
    const endpoint = '/api/classrooms/' + classroom + '/board'
    const state = await student.request.get(endpoint, { headers })
    verify(state.ok() && (await state.json()).arrows.some((arrow: { from: string; to: string }) =>
      arrow.from === 'a1' && arrow.to === 'a8'), 'The stored arrow did not reach the enrolled student.')
    const outsider = await r.page('free')
    verify((await outsider.request.get(endpoint, { headers })).status() === 404, 'An unassigned student could read the classroom.')
    return pass('The admin saved Active and Video URL. The coach and student saw the same meeting link, the student received the shared rook position and a1–a8 arrow, and an unassigned student was denied.')
  }),
  '17-5': disposable(async (r) => {
    const event = await tournament(r, 'Free Tournament', { registrationOpen: true, entryFee: 0, maxParticipants: 1 })
    const path = '/tournaments/' + event.slug
    const p = await r.visit(path, 'student')
    await button(p, 'Register for free').click()
    await expect(p.getByText(/You’re (already registered|registered for this tournament)\./)).toBeVisible()
    await r.visit(path, 'student')
    await button(p, 'Register for free').click()
    await expect(p.getByText('You’re already registered.')).toBeVisible()
    const second = await r.visit(path, 'free')
    await button(second, 'Register for free').click()
    await expect(second.getByText('This tournament is full.')).toBeVisible()
    const persisted = await tournament(r, 'Free Tournament', {})
    verify(persisted.players?.length === 1, 'The one-seat tournament has a duplicate or missing entry.')
    return pass('One student registered for the free event. A duplicate click added no entry, and another account was refused when the one seat was full.')
  }),
  '17-6': disposable(async (r) => {
    for (const format of ['swiss', 'round-robin', 'knockout']) {
      const event = await tournament(r, `Pairings ${format}`, { pairingFormat: format,
        players: sample.pairingNames.map((playerName, i) => ({ playerName, rating: 1800 - i * 100 })),
      })
      const coach = await r.visit('/coach/tournaments/' + event.slug, 'coach')
      if (!event.competitionRounds?.length) {
        await expect(coach.getByRole('heading', { name: 'Preview round 1' })).toBeVisible()
        await button(coach, 'Publish round').click()
      }
      const heading = coach.getByRole('heading', { name: 'Round 1 results' })
      await expect(heading).toBeVisible()
      const fields = coach.getByRole('combobox', { name: /Board \d+ result/ })
      await expect(fields).toHaveCount(2)
      for (const select of await fields.all()) await select.selectOption('1-0')
      await button(coach, 'Save results').click()
      await expect(coach.getByRole('heading', { name: 'Preview round 2' })).toBeVisible()
      const guest = await r.visit('/tournaments/' + event.slug)
      await expect(guest.getByRole('heading', { name: 'Competition results' })).toBeVisible()
      await expect(guest.getByText(/ vs .* · 1-0$/)).toHaveCount(2)
      await expect(guest.getByText(/ · 1 pts/)).toHaveCount(2)
    }
    return pass('Swiss, round-robin and knockout each published two boards, saved both results, previewed round two and showed the recorded outcomes and points publicly.')
  }),
  '17-7': disposable(async (r) => {
    const host = await r.visit('/play/simuls', 'coach')
    const title = 'Walkthrough Simul ' + r.name.slice(-65)
    const existing = host.getByRole('link', { name: title, exact: true })
    if (await existing.count()) await r.visit((await existing.getAttribute('href'))!, 'coach')
    else {
      await host.getByLabel('Exhibition name').fill(title)
      await host.getByLabel('Number of boards').fill('2')
      await host.getByLabel('Time per player').selectOption('10')
      await button(host, 'Create exhibition').click()
    }
    await expect(host.getByRole('heading', { name: title, exact: true })).toBeVisible({ timeout: 60000 })
    const first = (await host.getByRole('link', { name: /^Board 1/ }).getAttribute('href'))!
    const second = (await host.getByRole('link', { name: /^Board 2/ }).getAttribute('href'))!
    await r.visit(first, 'coach')
    const student = await r.visit(first, 'student')
    await readyBoard(student)
    if (await button(student, 'Join board').count()) await button(student, 'Join board').click()
    await expect(board(student)).toHaveAttribute('data-orientation', 'black')
    await readyBoard(host)
    if ((await board(host).getAttribute('data-position')) === DEFAULT_POSITION) {
      await host.bringToFront()
      await expect(host.getByText('Your move', { exact: true })).toBeVisible()
      await square(host, 'e2').click()
      await square(host, 'e4').click()
    }
    await student.bringToFront()
    await expect(board(student)).toHaveAttribute('data-position', / b /)
    await r.visit(first, 'student')
    await expect(board(student)).toHaveAttribute('data-orientation', 'black')
    const outsider = await r.page('free')
    verify((await outsider.request.get(first.replace('/play/', '/api/'), { headers })).status() === 404,
      'An unrelated account could enter the occupied board.')
    await r.visit(second, 'coach')
    await expect(board(host)).toHaveAttribute('data-position', DEFAULT_POSITION)
    await expect(host.getByText('Waiting for opponent', { exact: true })).toBeVisible()
    return pass('The coach opened two 10-minute boards. One student claimed Black, saw e2–e4 and retained their seat after reconnect. The second board stayed untouched and an unrelated account was denied the occupied seat.')
  }),
  '17-8': disposable(async (r) => {
    const student = await r.page('student')
    const { user } = await (await student.request.get('/api/users/me', { headers })).json()
    const guardian = await r.visit('/dashboard/guardian', 'guardian')
    const learner = guardian.getByRole('button', { name: user.name, exact: true })
    if (await learner.isVisible()) await learner.click()
    const report = guardian.locator('main section').filter({ hasText: sample.guardianNote })
    await expect(report.getByText(sample.guardianNote, { exact: true })).toBeVisible()
    await expect(report.getByText('Classes attended', { exact: true })).toBeVisible()
    await expect(report.getByText('Quizzes completed', { exact: true })).toBeVisible()
    const outsider = await r.visit('/dashboard/guardian', 'free')
    await expect(outsider.getByRole('heading', { name: 'Guardian progress reports' })).toHaveCount(0)
    await expect(outsider.getByText(sample.guardianNote, { exact: true })).toHaveCount(0)
    return pass('The linked guardian saw a student summary and the sample private note. An unrelated account saw neither.')
  }),
  '17-9': disposable(async (r) => {
    const coach = await r.visit('/coach/schedule', 'coach')
    await button(coach, /^By Branch/).click()
    const branch = coach.locator('section').filter({ has: coach.getByRole('heading', { name: sample.branch, exact: true }) })
    const row = branch.getByRole('listitem').filter({ has: coach.getByText(sample.cohort, { exact: true }) })
    await expect(row).toBeVisible()
    await expect(row).toContainText(/sat.*10:00/i)
    const student = await r.visit('/coach/schedule', 'student')
    await expect(student).toHaveURL(url => url.pathname === '/dashboard' && url.searchParams.get('access') === 'role', { timeout: 60000 })
    await expect(student.getByRole('heading', { name: sample.branch, exact: true })).toHaveCount(0)
    return pass('The coach saw the assigned Saturday cohort under the Madurai branch. A student could not open the staff timetable.')
  }),
  '17-10': disposable(async (r) => {
    const student = await r.visit('/dashboard/fees', 'student')
    const fee = student.getByRole('listitem').filter({ hasText: sample.fee })
    await expect(fee).toContainText('₹600.00')
    await expect(fee).toContainText('Due on 2025-12-01')
    await expect(fee).toContainText(/overdue/i)
    const outsider = await r.visit('/dashboard/fees', 'free')
    await expect(outsider.getByText('No academy fee records yet', { exact: true })).toBeVisible()
    await expect(outsider.getByText(sample.fee, { exact: true })).toHaveCount(0)
    return pass('The student saw their ₹600 sample fee marked overdue. An unrelated student could not see the charge.')
  }),
}
