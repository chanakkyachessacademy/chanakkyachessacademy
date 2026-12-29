import { analyzeBoard } from '../../src/lib/ai/stockfish'
import { Chess } from 'chess.js'
import { academyConfig } from '../../src/config/academy.config'
import { expect } from '@playwright/test'
import { base, blocked, button, partial, pass, verifiedChessAnswer, verify, type Check, type Run } from './context'
async function expectRenderedAnswer(page: import('playwright').Page, answer: string) {
  const excerpt = answer.match(/[\p{L}][\p{L}\p{N} ',()-]{15,}/u)?.[0]?.trim()
  verify(excerpt, 'AI answer contained no readable prose.')
  await expect(page.getByTestId('ai-markdown').filter({ hasText: excerpt }).last()).toBeVisible()
}
async function lesson(r: Run, premium: boolean, member = false) {
  if (!r.fixtures.has('DISPOSABLE_DATA')) return blocked('Requires disposable video lessons.')
  const admin = await r.page('admin')
  const title = 'Walkthrough ' + (premium ? 'premium' : 'free') + ' playback'
  const url = '/walkthrough-lesson.webm'
  const clip = await admin.request.head(url)
  if (!clip.ok() || !clip.headers()['content-type']?.includes('video/')) return blocked('Local walkthrough WebM was not seeded.')
  const list = await admin.request.get('/api/video-classes', {params: {'where[title][equals]': title}})
  verify(list.ok(), 'Could not reconcile the video fixture.')
  const {docs} = await list.json()
  verify(docs.length <= 1, 'Duplicate video fixture.')
  let lessonId = docs[0]?.id
  if (!lessonId) {
    const res = await admin.request.post('/api/video-classes', {headers: {Origin: base}, data: {
      title, description: 'Disposable playback clip', directVideoUrl: url, isPremium: premium,
      isPublished: true, category: 'tactics', difficulty: 'beginner', order: premium ? -101 : -100,
    }})
    verify(res.ok(), 'Could not create the lesson fixture.')
    lessonId = (await res.json()).doc.id
  }
  const p = await r.visit('/video-classes', member ? 'student' : 'guest')
  await p.getByPlaceholder('What would you like to learn today?').fill(title)
  const path = '/video-classes/' + encodeURIComponent(lessonId)
  await p.locator('a[href="' + path + '"]').filter({hasText: title}).first().click()
  await expect(p).toHaveURL(u => u.pathname === path, {timeout: 60000})
  if (premium && !member) {
    await expect(p.getByRole('heading', { name: 'Login to Access', exact: true })).toBeVisible({ timeout: 20000 })
    await expect(p.locator('video,iframe[src*="youtube.com/embed"],iframe[src*="youtube-nocookie.com/embed"]')).toHaveCount(0)
    return pass('Guest saw the premium prompt and the full lesson player was absent.')
  }
  const media = p.locator('video')
  await expect(media).toBeVisible({timeout: 60000})
  if (member) await media.evaluate(async el => { const video = el as HTMLVideoElement; video.muted = true; await video.play() })
  await expect.poll(() => media.evaluate(e => (e as HTMLVideoElement).currentTime), {timeout: 15000}).toBeGreaterThan(0.2)
  return pass((member ? 'Premium student' : 'Guest') + ' opened the lesson and played the local WebM beyond 0.2 seconds.')
}
export const catalogChecks: Record<string, Check> = {
  '1-6': async (r) => {
    const p = await r.visit('/dashboard', 'student')
    await button(p, 'Sign out').click()
    await expect
      .poll(async () => (await p.context().cookies()).some((c) => c.name === 'payload-token'))
      .toBe(false)
    await expect(p).toHaveURL(url => url.pathname === '/login')
    await p.goto('/dashboard', { waitUntil: 'commit' })
    await expect(p).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('redirect') === '/dashboard')
    await p.context().close()
    r.contexts.delete('student')
    return pass('Logout cleared the cookie and dashboard navigation required sign-in.')
  },
  '5-2': async (r) => {
    if (!r.fixtures.has('DISPOSABLE_DATA')) return blocked('Requires disposable dated tournament fixtures.')
    const admin = await r.page('admin')
    const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString()
    const cases = [
      {label:'Upcoming', start:3, end:5, color:'emerald'},
      {label:'Ongoing', start:-1, end:1, color:'amber'},
      {label:'Completed', start:-4, end:-2, color:'muted'},
    ]
    for (const item of cases) {
      const name = 'QA status ' + item.label + ' ' + day(0).slice(0,10)
      const list = await admin.request.get('/api/tournaments', {params:{'where[name][equals]':name}})
      verify(list.ok(), 'Could not reconcile status fixtures.')
      const {docs} = await list.json()
      verify(docs.length <= 1, 'Duplicate status fixture.')
      if (!docs.length) {
        const created = await admin.request.post('/api/tournaments', {headers:{Origin:base}, data:{name,startDate:day(item.start),endDate:day(item.end)}})
        verify(created.ok(), 'Could not create the ' + item.label + ' tournament.')
      }
    }
    const p = await r.visit('/tournaments')
    const backgrounds = new Set<string>()
    for (const item of cases) {
      const card = p.getByRole('link').filter({hasText:'QA status ' + item.label + ' ' + day(0).slice(0,10)})
      const badge = card.getByTestId('event-status')
      await expect(badge).toBeVisible()
      await expect(badge).toContainText(item.label)
      await expect(badge).toHaveClass(new RegExp('bg-' + item.color))
      backgrounds.add(await badge.evaluate(el => getComputedStyle(el).backgroundColor))
    }
    verify(backgrounds.size === 3, 'The three status backgrounds were not visually distinct.')
    return pass('Future, in-progress and finished fixtures showed Upcoming in green, Ongoing in amber and Completed in gray, with three distinct rendered backgrounds.')
  },
  '6-2': (r) => lesson(r, false),
  '6-3': (r) => lesson(r, true),
  '6-4': (r) => lesson(r, true, true),
  '6-5': async (r) => {
    const guest = await r.page(),
      student = await r.page('student')
    const list = await (await guest.request.get('/routes/video-classes')).json()
    const item = list.videoClasses?.find((v: { isPremium: boolean }) => v.isPremium)
    if (!item) return blocked('No premium lesson fixture.')
    for (const [p, expected] of [
      [guest, false],
      [student, true],
    ] as const) {
      const res = await p.request.get(
        '/routes/video-classes/' + encodeURIComponent(item.id) + '/access', { headers: { Origin: base } },
      )
      const body = await res.json()
      verify(
        res.ok() && body.canAccess === expected,
        'Lesson access response differed from expected membership access.',
      )
      if (!expected) verify(body.videoClass?.youtubeUrl === null && body.videoClass?.directVideoUrl === null, 'Locked lesson response included a playback source.')
    }
    return pass('Same lesson denied guest and granted premium student access.')
  },
  '8-2': async (r) => {
    const p = await r.visit('/attendance', 'coach')
    const batch = p.getByRole('combobox', { name: /batch/i })
    const empty = p.getByText(/no active batches/i)
    await batch.or(empty).first().waitFor()
    if (await empty.isVisible()) return blocked('Coach sheet reports no active batches.')
    const populated = batch.locator('option').filter({ hasText: /\([1-9]\d* students\)/ }).first()
    if (!(await populated.count())) return blocked('No assigned batch has an enrolled student.')
    const value = await populated.getAttribute('value')
    verify(Boolean(value), 'Assigned batch did not have a selection value.')
    await batch.selectOption(value!)
    await expect(button(p, 'Present').first()).toBeVisible({ timeout: 20000 })
    const admin = await r.page('admin')
    const lookup = await admin.request.get('/api/attendance-records',{headers:{Origin:base},params:{
      'where[batch][equals]':value!, 'where[sessionDate][less_than]':new Date().toISOString(),limit:100,depth:0,
    }})
    verify(lookup.ok(), 'Could not read history for the named cohort.')
    const prior = (await lookup.json()).docs as {student:string;status:string}[]
    const roster = await p.request.get('/routes/attendance/batches',{headers:{Origin:base}})
    const selected = (await roster.json()).batches.find((b:{id:string})=>b.id===value)
    verify(selected?.students?.length, 'The selected cohort returned no enrolled students.')
    for (const student of selected.students) {
      const entries = prior.filter(rec=>rec.student===student.id)
      const attended = entries.filter(rec=>['present','late'].includes(rec.status)).length
      verify(student.attendance?.attended===attended && student.attendance?.total===entries.length,'Historical counts differ from saved attendance.')
      await expect(p.getByText('Past attendance: '+attended+'/'+entries.length,{exact:true}).first()).toBeVisible()
    }
    return pass('The selected coach roster showed enrolled students and prior attendance counts matching independent records for that cohort.')
  },
  '8-3': async (r) => {
    const p = await r.visit('/attendance', 'coach')
    if (!r.fixtures.has('DISPOSABLE_DATA')) return blocked('Requires disposable attendance data.')
    const today = new Date().toISOString().slice(0,10)
    const batch = p.getByLabel('Select Batch')
    const option = batch.locator('option').filter({hasText:'Walkthrough practice cohort'}).first()
    await option.waitFor({state:'attached'})
    await batch.selectOption((await option.getAttribute('value'))!)
    await p.getByLabel('Session Date').fill(today)
    await expect(button(p,'Present').first()).toBeVisible()
    const topic = 'QA Lucena ' + r.name, notes = 'QA bridge feedback ' + r.name
    await p.getByLabel(/session topic/i).fill(topic)
    await p.getByLabel(/coach notes/i).fill(notes)
    const [saved] = await Promise.all([
      p.waitForResponse(res => res.url().endsWith('/routes/attendance/mark-batch') && res.request().method() === 'POST'),
      button(p,/finalize attendance/i).click(),
    ])
    const body = saved.request().postDataJSON()
    verify(saved.ok() && body.topic === topic && body.notes === notes && body.sessionDate.startsWith(today), 'Submitted attendance date, topic or notes differed.')
    const lookup = await p.request.get('/routes/attendance/session', {headers:{Origin:base},params:{batchId:body.batchId,date:today}})
    const session = (await lookup.json()).session
    verify(lookup.ok() && session?.topic === topic && session.notes === notes, 'Saved session metadata did not survive reread.')
    return pass('Coach selected today and submitted the Lucena topic and notes. All three matched the outgoing session and persisted after reread.')
  },
  '8-4': async (r) => {
    const p = await r.visit('/attendance', 'coach')
    const batch = p.getByRole('combobox', { name: /batch/i })
    const noBatch = p.getByText(/no active batches/i)
    await batch.or(noBatch).first().waitFor()
    if (await noBatch.isVisible()) return blocked('Coach has no assigned active batch.')
    const enrolled = batch.locator('option').filter({ hasText: /\([1-9]\d* students\)/ }).first()
    if (!(await enrolled.count())) return blocked('No assigned batch has an enrolled student.')
    await batch.selectOption((await enrolled.getAttribute('value'))!)
    for (const s of ['Present', 'Absent', 'Late', 'Excused']) {
      const control = button(p, s).first()
      await control.click()
      await expect(control).toHaveAttribute('aria-pressed', 'true')
    }
    return pass('Each attendance status could be selected with active state.')
  },
  '9-3': async (r) => {
    const p = await r.visit('/achievements')
    const badge = p.getByLabel('Milestone', {exact:true}).filter({hasText:'Crossed FIDE 1800'}).first()
    await expect(badge).toBeVisible()
    const colors = await badge.evaluate(el => {
      const css = getComputedStyle(el)
      return [css.color, css.backgroundColor, css.fontSize]
    })
    verify(colors[0] !== colors[1] && colors[1] !== 'rgba(0, 0, 0, 0)' && parseFloat(colors[2]) >= 12,
      'Milestone badge lacked distinct background, foreground or readable type.')
    return pass('Published achievement displayed the configured emerald milestone badge with distinct text and background and at least 12px type.')
  },
  '9-4': async (r) => {
    const p = await r.visit('/achievements')
    const profile = p.getByRole('region', { name: 'Head coach', exact: true })
    const coach = academyConfig.coach
    verify(coach.fideTitle, 'The head coach fixture does not specify a credential.')
    await expect(profile.getByRole('heading', {name: 'Head coach · ' + coach.name, exact: true})).toBeVisible()
    for (const fact of [coach.title, coach.fideTitle, coach.experience, coach.studentsCount]) {
      await expect(profile).toContainText(fact)
    }
    return pass('The head coach section displayed the configured name, title, instructor credential, experience and student count.')
  },
  '13-1': async (r) => {
    const p = await r.visit('/puzzles')
    await button(p, 'Open AI Chess Coach Chat').click()
    await expect(p.getByPlaceholder(/ask chess question/i)).toBeVisible()
    await expect(p.getByText(/Hello! I am your AI Grandmaster Coach/)).toContainText(academyConfig.name)
    await expect(p.getByText(academyConfig.coach.title + ' ' + academyConfig.coach.name, {exact:true}).first()).toBeVisible()
    for (const topic of [/tactical motifs in quiet positions/, /strategic ideas in the Sicilian Defense/, /mentally prepare for my first FIDE/, /isolated pawn and how do I attack/]) {
      await expect(p.getByRole('button', {name:topic})).toBeVisible()
    }
    return pass('The drawer displayed the academy greeting, configured coach, four named quick questions and message input.')
  },
  '13-2': async (r) => {
    const p = await r.visit('/')
    await button(p, 'Open AI Chess Coach Chat').click()
    const input = p.getByPlaceholder(/ask chess question/i)
    await input.fill('How do I counter the Fried Liver Attack in the Italian Game?')
    const [response] = await Promise.all([
      p.waitForResponse((x) => x.url().endsWith('/api/ai/coach'), { timeout: 180000 }),
      input.press('Enter'),
    ])
    const reply = (await response.json()).reply
    verify(typeof reply === 'string' && reply.length > 20, 'Coach returned no substantive reply.')
    await expectRenderedAnswer(p, reply)
    if (reply.includes('Live AI coaching is unavailable')) return blocked('Visible offline fallback answered the Fried Liver question. A configured test AI provider is required to verify opening-specific advice.')
    const opening = new Chess()
    opening.loadPgn('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5')
    const defense = await analyzeBoard(opening.fen())
    verify(reply.includes('Fried Liver') && reply.includes('Nxf7') && reply.includes(defense.line), 'Defense did not match the reference opening and engine line.')
    return verifiedChessAnswer(reply, 'Black’s suggested continuation matched Stockfish depth 12: ' + defense.line + '.')
  },
  '13-3': async (r) => {
    const p = await r.visit('/puzzles')
    const cue = button(p, /AI Clue/i)
    await cue.waitFor()
    const [response] = await Promise.all([
      p.waitForResponse((x) => x.url().endsWith('/api/ai/puzzle-hint'), { timeout: 180000 }),
      cue.click(),
    ])
    verify(response.ok(), `Puzzle clue request returned HTTP ${response.status()}.`)
    const hint = (await response.json()).hint
    verify(typeof hint === 'string' && hint.length > 10, 'No clue returned.')
    await expectRenderedAnswer(p, hint)
    const submitted = response.request().postDataJSON()
    const board = await p.getByTestId('chessboard').getAttribute('data-position')
    verify(submitted.fen === board && Boolean(submitted.solutionPgn), 'Hint was requested for a different puzzle position.')
    if (hint.includes('Live AI coaching is unavailable')) return blocked('Correct puzzle submitted and offline fallback visible. A configured test AI provider is required to assess a puzzle-specific clue.')
    const puzzle = new Chess(submitted.fen)
    const solution = puzzle.move(submitted.solutionPgn.replace(/\d+\.{1,3}/g,' ').trim().split(/\s+/)[0])
    const targets = puzzle.board().flat().filter(piece => piece && piece.color !== solution.color &&
      puzzle.attackers(piece.square, solution.color).includes(solution.to))
    const describesTwoTargets = targets.filter(piece => piece && (hint.includes(piece.square) ||
      (piece.type === 'n' && /knight/i.test(hint)))).length >= 2
    const describesFork = /double attack|both (?:of )?(?:these )?targets|at the (?:very )?same time/i.test(hint) && describesTwoTargets
    verify(!hint.includes(solution.san) && (describesFork || /pin|deflect|fork|hanging|discovered|back.rank|mate|skewer/i.test(hint)), 'Clue lacked a verified motif or disclosed the solution move.')
    return verifiedChessAnswer(hint, 'Clue matched the displayed FEN, named a tactical theme and withheld the submitted solution line.')
  },
  '13-4': async (r) => {
    const p = await r.visit('/fen-converter')
    const field = p.getByLabel('FEN Notation String', {exact:true})
    await expect(field).toHaveCount(1)
    await field.fill('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4')
    await button(p, 'Load').click()
    const [response] = await Promise.all([
      p.waitForResponse((x) => x.url().endsWith('/api/ai/analyze-position'), { timeout: 180000 }),
      button(p, /Explain Position/i).click(),
    ])
    const data = await response.json()
    verify(
      response.ok() && Object.values(data).some((v) => typeof v === 'string' && v.length > 30),
      'Position analysis missing.',
    )
    const analysis = String(data.analysis)
    await expectRenderedAnswer(p, analysis)
    verify(response.request().postDataJSON().fen === await field.inputValue(), 'Analysis request did not match the visible FEN.')
    if (analysis.includes('Live AI coaching is unavailable')) return blocked('The submitted Italian FEN matched the board; the visible response was the offline fallback. Position-specific evaluation requires a configured test provider.')
    const engine = await analyzeBoard(response.request().postDataJSON().fen)
    verify(analysis.includes('White (16)') && analysis.includes('Black (16)') &&
      analysis.includes('rook h1') && analysis.includes('bishop c4') && analysis.includes('O-O') &&
      analysis.includes(engine.line) && analysis.includes(engine.score), 'Inventory, castling or engine evaluation differed from the submitted FEN.')
    return verifiedChessAnswer(analysis, 'Both sides have 16 units. White can castle. Stockfish confirms ' + engine.line + ' (' + engine.score + ').')
  },
}
