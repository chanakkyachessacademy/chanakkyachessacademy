import { readFile } from 'node:fs/promises'
import { expect } from '@playwright/test'
import type { Page } from 'playwright'
import { Chess } from 'chess.js'
import { academyChecks, tournamentResultCorrection } from './academy-checks'
import { academyExtensionChecks } from './academy-extension-checks'
import { academySamples } from './academy-fixtures'
import { chessChecks } from './chess'
import { base, credentials, guideOrigin, MissingFixture, partial, pass, verify, type Check, type Run } from './context'
import { academyDate, previousAcademyMonth } from '../../src/lib/academy/maintenance'
import { portalChecks } from './portal-checks'
import { connectedAcademyJourney } from './release-journey'
import { inquiries } from './inquiry'

const headers = { Origin: base }
const adminManagementPath = /^\/admin\/(?:(?:collections|globals)\/[^/]+|branch-schedules|exhibitions|tournament-pairings|ai-tools)$/

async function open(page: Page, route: string) {
  const response = await page.goto(route, { waitUntil: 'domcontentloaded' })
  verify(response?.ok(), `Could not open ${route}.`)
}

async function revealAdminNavigation(page: Page) {
  await page.locator('.nav--nav-hydrated').waitFor({ state: 'attached' })
  const toggle = page.getByRole('button', { name: 'Open Menu', exact: true }).filter({ visible: true }).first()
  if (await toggle.isVisible()) await toggle.click()
  await expect(page.getByRole('button', { name: 'Close Menu', exact: true }).filter({ visible: true }).first()).toBeVisible()
}

async function adminManagementLinks(page: Page) {
  await revealAdminNavigation(page)
  const links = await page.locator('.nav a[href]').filter({ visible: true }).evaluateAll(elements =>
    elements.map(element => element.getAttribute('href') ?? ''))
  return [...new Set(links.filter(href => adminManagementPath.test(href)))].sort()
}

async function followAdminManagementLink(page: Page, path: string) {
  await revealAdminNavigation(page)
  await page.locator(`.nav a[href="${path}"]`).filter({ visible: true }).first().click()
  await expect(page, `Admin navigation did not reach ${path}`).toHaveURL(url => url.pathname === path)
  await expect(page.locator('h1').first()).toBeVisible()
}

function requireDisposable(run: Run) {
  if (!run.fixtures.has('DISPOSABLE_DATA')) throw new MissingFixture('Use a disposable academy database.')
}

function lexical(text: string, type: 'paragraph' | 'heading' = 'paragraph') {
  return { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [
    { type, ...(type === 'heading' ? { tag: 'h1' } : {}), version: 1, direction: 'ltr', format: '', indent: 0, children: [
      { type: 'text', version: 1, text, detail: 0, format: 0, mode: 'normal', style: '' },
    ] },
  ] } }
}

async function publicArticleFixture(run: Run) {
  requireDisposable(run)
  const admin = await run.page('admin')
  const response = await admin.request.get('/api/posts', {
    headers, params: { 'where[slug][contains]': 'walkthrough-lucena-article-', limit: 13, depth: 0 },
  })
  verify(response.ok(), 'Could not load the published article fixtures.')
  const existing = new Set((await response.json()).docs.map((doc: { slug: string }) => doc.slug))
  for (let i = 1; i <= 13; i++) {
    const slug = 'walkthrough-lucena-article-' + i
    if (existing.has(slug)) continue
    const result = await admin.request.post('/api/posts', { headers, data: {
      title: 'Walkthrough Lucena article ' + i, slug, _status: 'published',
      content: lexical('The bridge shelters the king from checks.'),
    } })
    verify(result.ok(), 'Could not publish walkthrough article ' + i + '.')
  }
}

async function leaveRequest(run: Run) {
  requireDisposable(run)
  const student = await run.visit('/dashboard/attendance', 'student')
  const batch = academySamples.cohort
  const date = academyDate(new Date(Date.now() + 7 * 86400_000))
  const reason = 'Walkthrough tournament travel ' + run.name
  const leave = '/api/attendance-leave-requests'
  await expect(student.getByRole('heading', { name: 'My Attendance' })).toBeVisible()
  const attendance = await student.request.get('/routes/attendance/my-attendance', { headers })
  verify(attendance.ok(), 'Could not read the saved attendance totals.')
  const { records, stats } = await attendance.json()
  verify(stats.totalSessions === records.length, 'The attendance total disagrees with the saved sessions.')
  await expect(student.getByText('Attendance Rate', { exact: true }).locator('..')).toContainText(stats.attendanceRate + '%')
  const prior = await student.request.get(leave, { headers, params: { 'where[reason][equals]': reason, depth: 0 } })
  verify(prior.ok(), 'The student could not load their own leave requests.')
  let id: string | undefined = (await prior.json()).docs[0]?.id
  if (!id) {
    await student.getByRole('button', { name: 'Request leave' }).click()
    const dialog = student.getByRole('dialog', { name: 'Request planned leave' })
    await dialog.getByLabel('Batch').selectOption({ label: batch })
    await dialog.getByLabel('Leave date').fill(date)
    await dialog.getByLabel('Reason for absence').fill(reason)
    const pending = student.waitForResponse(response => response.url().endsWith(leave) && response.request().method() === 'POST')
    await dialog.getByRole('button', { name: 'Submit request' }).click()
    const submitted = await pending
    verify(submitted.ok(), 'The leave request did not save. HTTP ' + submitted.status() + '.')
    id = (await submitted.json()).doc.id
    await expect(student.getByRole('status').filter({ hasText: 'Leave request saved.' })).toBeVisible()
  }
  verify(id, 'The saved request has no record ID.')
  await student.reload({ waitUntil: 'domcontentloaded' })
  await expect(student.getByRole('region', { name: 'My leave requests' }).getByText(reason)).toBeVisible()
  const coach = await run.visit('/coach/attendance', 'coach')
  await expect(coach.getByRole('region', { name: 'Student leave requests' }).getByText(reason)).toBeVisible()
  const messages = await coach.request.get('/api/notifications', { headers, params: { 'where[link][equals]': '/coach/attendance#leave-requests', limit: 100 } })
  verify(messages.ok(), 'The assigned coach could not read notifications.')
  const notices = (await messages.json()).docs.filter((doc: { message: string }) => doc.message.includes(batch) && doc.message.includes(date))
  verify(notices.length === 1, 'Expected one notification for the assigned coach.')
  const outsider = await run.visit('/dashboard/attendance', 'free')
  await expect(outsider.getByRole('region', { name: 'My leave requests' }).getByText(reason)).toHaveCount(0)
  const denied = await outsider.request.get(leave + '/' + id, { headers })
  verify([403, 404].includes(denied.status()), 'An unrelated student could read the leave record.')
  const unassigned = await run.visit('/coach/attendance', 'manager')
  await expect(unassigned.getByRole('region', { name: 'Student leave requests' }).getByText(reason)).toHaveCount(0)
  verify([403, 404].includes((await unassigned.request.get(leave + '/' + id, { headers })).status()), 'An unrelated coach could read the leave record.')
  return pass('The attendance rate matched the saved records. Leave persisted after reload, notified the assigned coach once, and stayed hidden from unrelated accounts.')
}

async function sparring(run: Run, mode: 'invite' | 'sync' | 'reconnect' | 'resign' | 'draw') {
  requireDisposable(run)
  const browser = (await run.page()).context().browser()
  verify(browser, 'A browser is required for two independent game seats.')
  const [white, black] = await Promise.all([browser.newContext({ baseURL: base }), browser.newContext({ baseURL: base })])
  let stage = 'open the game lobby'
  try {
    const host = await white.newPage()
    const guest = await black.newPage()
    await host.goto('/play')
    await host.getByRole('button', { name: /Standard rapid/i }).first().click()
    await host.getByRole('button', { name: /White/ }).first().click()
    await host.getByRole('button', { name: /Create Game Link/i }).click()
    stage = 'open the new White seat'
    await expect(host).toHaveURL(/\/play\/spar-[a-zA-Z0-9]+/, { timeout: 30_000 })
    const path = new URL(host.url()).pathname
    stage = 'open the invitation as Black'
    await guest.goto(path, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    const board = (page: Page) => page.getByTestId('chessboard').first()
    await expect(board(host)).toHaveAttribute('data-orientation', 'white')
    await expect(board(guest)).toHaveAttribute('data-orientation', 'black')
    if (mode === 'invite') return pass('Two independent contexts opened the same invite and received White and Black respectively.')
    stage = 'connect both seats and synchronize the moves'
    const game = new Chess()
    for (const [page, from, to] of [[host, 'e2', 'e4'], [guest, 'e7', 'e5']] as const) {
      await expect(page.getByText(/Dots show legal moves/i)).toBeVisible({ timeout: 35_000 })
      await board(page).locator(`[data-square="${from}"]`).click()
      await board(page).locator(`[data-square="${to}"]`).click()
      game.move({ from, to })
      for (const seat of [host, guest]) await expect(board(seat)).toHaveAttribute('data-position', game.fen())
    }
    if (mode === 'sync') return pass('Both browser seats showed the same saved board and side to move after 1. e4 e5.')
    if (mode === 'resign') {
      stage = 'resign and receive the result in both seats'
      const saved = host.waitForResponse(response => response.url().endsWith('/sync') &&
        response.request().postDataJSON()?.status === 'resigned')
      host.once('dialog', dialog => dialog.accept())
      await host.getByRole('button', { name: 'Resign', exact: true }).click()
      verify((await saved).ok(), 'The resignation did not save.')
      for (const seat of [host, guest]) await expect(seat.getByText(/Resignation.*BLACK Wins/i)).toBeVisible()
      stage = 'reload the saved result'
      await guest.reload()
      await expect(guest.getByText(/Resignation.*BLACK Wins/i)).toBeVisible({timeout:20000})
      await expect(board(guest)).toHaveAttribute('data-position', game.fen())
      stage = 'return to match history'
      await guest.getByRole('link', { name: 'Play Another Match' }).click()
      await expect(guest.getByRole('heading', { name: 'Recent Match History' })).toBeVisible({timeout:20000})
      stage = 'reopen the matching result'
      const reopen = guest.getByRole('link', { name: 'Reopen' }).and(guest.locator('a[href="' + path + '"]'))
      await expect(reopen).toHaveAttribute('href', path)
      await reopen.click()
      await expect(guest.getByText(/Resignation.*BLACK Wins/i)).toBeVisible({timeout:20000})
      return pass('Both browsers showed the same winner after White resigned. The final board survived reload, and Recent Match History reopened the finished room.')
    }
    if (mode === 'draw') {
      stage = 'decline the first draw offer and make a second offer'
      const offer = host.getByRole('button', { name: 'Offer Draw', exact: true })
      await offer.click()
      await guest.getByRole('button', { name: 'Decline', exact: true }).click()
      await expect(offer).toBeEnabled()
      await offer.click()
      stage = 'accept and persist the draw'
      const saved = guest.waitForResponse(response => response.url().endsWith('/sync') &&
        response.request().postDataJSON()?.status === 'draw')
      await guest.getByRole('button', { name: 'Accept Draw', exact: true }).click()
      verify((await saved).ok(), 'The draw did not save.')
      for (const seat of [host, guest]) await expect(seat.getByRole('heading', { name: 'Game Drawn' })).toBeVisible()
      await host.reload()
      await expect(host.getByRole('heading', { name: 'Game Drawn' })).toBeVisible()
      await expect(board(host)).toHaveAttribute('data-position', game.fen())
      return pass('Black declined the first offer and White could offer again. The accepted draw appeared in both browsers, with the final position preserved on reload.')
    }
    const clock = async (color: 'white' | 'black') => {
      const time = await guest.getByTestId('clock-' + color).innerText()
      const [minutes, seconds] = time.split(':').map(Number)
      return minutes * 60 + seconds
    }
    const before = { white: await clock('white'), black: await clock('black') }
    await guest.reload()
    await expect(board(guest)).toHaveAttribute('data-position', game.fen())
    await expect(board(guest)).toHaveAttribute('data-orientation', 'black')
    for (const color of ['white', 'black'] as const) {
      verify(Math.abs(await clock(color) - before[color]) <= 3, `${color} clock jumped after reload.`)
    }
    return pass('Black recovered the same seat, position after 1. e4 e5, and clock readings within three seconds of the pre-reload values.')
  } catch (error) {
    if (mode === 'resign' || mode === 'draw') {
      const detail = error instanceof Error ? error.message.split('\n')[0] : 'unknown error'
      verify(false, `Could not ${stage}. ${detail}`)
    }
    throw error
  } finally {
    await Promise.all([white.close(), black.close()])
  }
}

export const releaseBrowserChecks: Record<string, Check> = {
  '31-1': run => sparring(run, 'resign'),
  '31-9': run => sparring(run, 'draw'),
  '27-3': connectedAcademyJourney,
  '22-1': async (run) => {
    const page = await run.visit('/')
    for (const [href, destination] of [
      ['/courses', '/courses'], ['/plans', '/plans'],
    ]) {
      await open(page, '/')
      const action = page.locator(`main a[href="${href}"]`).filter({ visible: true }).first()
      await action.click()
      await expect.poll(() => new URL(page.url()).pathname, { timeout: 30000 }).toBe(destination)
      if (destination === '/login') verify(new URL(page.url()).searchParams.get('redirect') === href, 'Booking sign-in lost its return link.')
    }
    return pass('The homepage course CTA opened the public catalog and the fee link opened monthly coaching prices.')
  },
  '22-3': async (run) => {
    requireDisposable(run)
    const admin = await run.page('admin')
    const slug = 'walkthrough-academy-information'
    const title = 'Walkthrough Academy Information'
    const lookup = await admin.request.get('/api/pages', { headers, params: { 'where[slug][equals]': slug } })
    verify(lookup.ok(), 'Could not load public page fixtures.')
    if (!(await lookup.json()).totalDocs) {
      const result = await admin.request.post('/api/pages', { headers, data: {
        slug, title, _status: 'published', hero: { type: 'lowImpact', richText: lexical(title, 'heading') },
        layout: [{ blockType: 'content', columns: [{ size: 'full', richText: lexical('Academy walkthrough page.') }] }],
      } })
      verify(result.ok(), 'Could not publish the academy page fixture.')
    }
    const page = await run.visit('/' + slug)
    await expect(page.getByText('Academy walkthrough page.', { exact: true })).toBeVisible()
    await page.goto('/walkthrough-page-that-does-not-exist')
    await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible()
    return pass('Opened a published academy page as a guest and confirmed the visible missing-page screen.')
  },
  '22-4': async (run) => {
    await publicArticleFixture(run)
    const href = '/posts/walkthrough-lucena-article-1'
    const page = await run.visit('/search')
    const query = 'Walkthrough Lucena article 1'
    await page.getByRole('textbox', { name: 'Search', exact: true }).fill(query)
    await expect(page).toHaveURL(url => url.searchParams.get('q') === query, { timeout: 20000 })
    const result = page.locator(`a[href="${href}"]`).filter({ visible: true }).first()
    await expect(result).toBeVisible({ timeout: 20000 })
    await result.click()
    await expect(page).toHaveURL(url => url.pathname === href, { timeout: 20000 })
    return pass('Public search found and opened the published article at ' + href + '.')
  },
  '22-5': async (run) => {
    const page = await run.visit('/search')
    await expect(page.getByRole('heading', { name: 'Search' })).toBeVisible()
    const input = page.getByPlaceholder('Search', { exact: true })
    await input.fill('')
    await input.press('Enter')
    await expect(input).toBeEditable()
    await input.fill('walkthrough unmatched xyzpqv')
    await input.press('Enter')
    await expect(page.getByText('No results found.')).toBeVisible()
    return pass('Empty search stayed usable and the unmatched query showed the results empty state.')
  },
  '22-6': async (run) => {
    await publicArticleFixture(run)
    const page = await run.visit('/posts')
    const cards = page.locator('a[href^="/posts/"]:not([href^="/posts/page/"])').filter({ visible: true })
    const first = await cards.first().getAttribute('href', { timeout: 5000 }).catch(() => null)
    if (!first) throw new MissingFixture('Publish an article for the public list.')
    await cards.first().click()
    await expect(page).toHaveURL(base + first)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await run.visit('/posts')
    const next = page.getByRole('button', { name: 'Go to next page', exact: true })
    if (!await next.isVisible()) return partial('The article card opened its public detail. Pagination requires a second populated article page.')
    await next.click()
    await expect(page).toHaveURL(base + '/posts/page/2', { timeout: 30000 })
    await expect(cards.first()).not.toHaveAttribute('href', first)
    return pass('An article opened from the index and the next page displayed a different article.')
  },
  '22-7': async (run) => {
    const page = await run.visit('/courses')
    const course = page.getByRole('link', { name: /Beginner Training Sampler/ }).first()
    if (!await course.isVisible()) throw new MissingFixture('Seed the client demo Beginner Training Sampler.')
    await course.click()
    await expect(page).toHaveURL(url => url.pathname === '/courses/beginner-training-sampler', { timeout: 20000 })
    await expect(page.getByRole('heading', { name: 'Beginner Training Sampler', level: 1, exact: true })).toBeVisible()
    const curriculum = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Course Curriculum' }) })
    const modules = await curriculum.getByRole('heading', { level: 3 }).allTextContents()
    verify(modules.length > 0, 'The published course has no visible modules.')
    const lessons = await curriculum.locator('a[href^="/video-classes/"]').evaluateAll(elements =>
      elements.map(element => ({ href: element.getAttribute('href'), label: element.textContent?.trim() })))
    verify(lessons.length > 0 && lessons.every(lesson => lesson.href && lesson.label), 'The curriculum is missing a lesson link or name.')
    for (const lesson of lessons) {
      await run.visit(lesson.href!)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      const signIn = page.getByRole('link', { name: 'Login to Access', exact: true })
      if (lesson.label?.includes('Member playback demo')) {
        await expect(signIn.first()).toBeVisible()
        const redirects = await signIn.evaluateAll(links => links.map(link =>
          new URL((link as HTMLAnchorElement).href).searchParams.get('redirect')))
        expect(redirects).toEqual(redirects.map(() => lesson.href))
      } else {
        await expect(signIn).toHaveCount(0)
      }
    }
    return pass(`A guest read ${modules.length} named module(s) and opened all ${lessons.length} named lesson(s). Both premium sign-in links preserved the correct lesson destination.`)
  },
  '22-9': async (run) => {
    const page = await run.visit('/leaderboard')
    for (const [title, pattern] of [
      ['Puzzle Champions', /\d+ solved|No puzzle attempts yet/],
      ['Attendance Stars', /\d+ sessions|No attendance records yet/],
    ] as const) {
      const section = page.getByRole('heading', { name: title }).locator('../..')
      await expect(section.getByText(pattern).first()).toBeVisible()
      await expect(section).not.toContainText(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i)
    }
    return pass('Both public leaderboards showed rankings or their empty states without rendering email addresses.')
  },
  '22-10': async (run) => {
    const page = await run.page()
    for (const [path, alias] of [
      ['/contact', '/contacts'], ['/privacy', '/privacy-policy'], ['/terms', '/terms-of-service'], ['/refund-policy', null],
    ] as const) {
      await open(page, path)
      const heading = page.getByRole('heading', { level: 1 }).first()
      await expect(heading).toBeVisible()
      const title = await heading.innerText()
      if (alias) {
        await open(page, alias)
        await expect(heading).toHaveText(title)
      }
    }
    return pass('Four public pages rendered and each alias showed the same heading as its primary page.')
  },
  '23-1': async (run) => {
    const page = await run.visit('/dashboard', 'student')
    await expect(page.getByText('Tactical Puzzles', { exact: true })).toBeVisible()
    const next = page.getByRole('link', { name: 'View booking' })
      .or(page.getByRole('link', { name: /Continue learning/ })).first()
    if (!await next.isVisible()) return partial('The dashboard displayed progress. No upcoming class or active lesson was seeded for this learner.')
    await next.click()
    await expect(page).toHaveURL(url => url.hash === '#private-sessions' || url.pathname.startsWith('/courses/'))
    return pass('Student progress rendered and the next activity link reached the saved booking section or current course.')
  },
  '23-2': async (run) => {
    requireDisposable(run)
    const title = 'Walkthrough homework ' + run.name
    const coach = await run.visit('/coach/students', 'coach')
    const homeworkTab = coach.getByRole('button', { name: /Homework Tracker/ })
    const student = await run.page('student')
    const { user } = await (await student.request.get('/api/users/me', { headers })).json()
    verify(user?.id, 'Could not identify the synthetic homework student.')
    const record = await coach.request.get('/api/homework', { headers, params: { 'where[title][equals]': title, limit: 1 } })
    verify(record.ok(), 'Could not reconcile the homework fixture.')
    const item = (await record.json()).docs[0]
    if (item) {
      const admin = await run.page('admin')
      const removed = await admin.request.delete('/api/homework/' + item.id, { headers })
      verify(removed.ok(), 'Could not reset this run’s synthetic homework.')
    }
    await homeworkTab.click()
    await coach.getByRole('button', { name: 'Assign homework', exact: true }).click()
    await coach.getByLabel('Search recipients').fill(user.name)
    await coach.getByRole('checkbox', {name: new RegExp(user.name)}).check()
    await coach.getByLabel('Title', { exact: true }).fill(title)
    await coach.getByLabel('Instructions').fill('Explain the bridge in the Lucena rook ending.')
    await coach.getByLabel('Due date (India time)').fill(academyDate(new Date(Date.now() + 7 * 86400_000)))
    await coach.getByRole('button', { name: 'Send to 1 student', exact: true }).click()
    const coachItem = coach.getByRole('listitem').filter({ has: coach.getByRole('heading', { name: new RegExp(title) }) })
    await expect(coachItem.getByText('Assigned', { exact: true })).toBeVisible()
    await run.visit('/dashboard', 'student')
    const studentItem = student.getByRole('listitem').filter({ has: student.getByRole('heading', { name: title, exact: true }) })
    const openStudentHomework = async () => {
      const open = studentItem.getByRole('button', { name: 'Open', exact: true })
      await expect(studentItem).toBeVisible()
      if (await open.isVisible()) await open.click()
    }
    await openStudentHomework()
    await studentItem.getByLabel('Answer or annotated PGN').fill('Use the rook as a shield.')
    await studentItem.getByRole('button', { name: 'Submit answer', exact: true }).click()
    await expect(studentItem.getByText('Submitted', { exact: true })).toBeVisible()
    await run.visit('/coach/students', 'coach')
    await homeworkTab.click()
    await coachItem.getByLabel('Feedback for student').fill('Add the square where you build the bridge.')
    await coachItem.getByRole('button', { name: 'Request revisions' }).click()
    await expect(coachItem.getByText('Needs revision', { exact: true })).toBeVisible()
    await run.visit('/dashboard', 'student')
    await openStudentHomework()
    await expect(studentItem.getByText('Add the square where you build the bridge.')).toBeVisible()
    await studentItem.getByLabel('Answer or annotated PGN').fill('Build the bridge on the fourth rank.')
    await studentItem.getByRole('button', { name: 'Resubmit answer', exact: true }).click()
    await expect(studentItem.getByText('Submitted', { exact: true })).toBeVisible()
    await student.reload()
    await expect(studentItem.getByText('Submitted', { exact: true })).toBeVisible()
    return pass('Coach assigned homework, student submitted it, coach requested a revision, and the revised submission remained after reload.')
  },
  '23-3': async (run) => {
    requireDisposable(run)
    const admin = await run.page('admin')
    const me = await (await run.page('student')).request.get('/api/users/me', { headers })
    const { user } = await me.json()
    verify(user?.id, 'The notification fixture needs the signed-in student.')
    const message = 'Walkthrough notification ' + run.name
    const existing = await admin.request.get('/api/notifications', { headers, params: { 'where[message][equals]': message, limit: 1 } })
    verify(existing.ok(), 'Could not check the notification fixture.')
    let record = (await existing.json()).docs[0]
    if (!record || record.isRead) {
      const saved = await (record
        ? admin.request.patch('/api/notifications/' + record.id, { headers, data: { isRead: false } })
        : admin.request.post('/api/notifications', { headers, data: { user: user.id, message, type: 'general', link: '/dashboard/fees' } }))
      verify(saved.ok(), 'Could not prepare the unread notification.')
      record = (await saved.json()).doc
    }
    const page = await run.visit('/dashboard', 'student')
    await page.getByRole('button', { name: 'Notifications', exact: true }).click()
    await page.getByRole('link', { name: new RegExp(message) }).click()
    await expect(page).toHaveURL(base + '/dashboard/fees')
    await page.reload()
    await expect.poll(async () => {
      const response = await page.request.get('/api/notifications/' + record.id, { headers })
      return response.ok() && (await response.json()).isRead
    }).toBe(true)
    return pass('Clicking the student notification opened Academy Fees and its read status remained saved after reload.')
  },
  '23-5': leaveRequest,
  '23-4': async (run) => {
    const result = await portalChecks['21-2'](run)
    if (result.outcome !== 'Pass') return result
    const page = await run.visit('/dashboard/classrooms', 'student')
    await expect(page.getByText(academySamples.classroom, { exact: true })).toBeVisible()
    return pass(result.evidence + ' The classroom was also listed for the enrolled student.')
  },
  '23-6': academyChecks['17-3'],
  '23-9': async (run) => {
    requireDisposable(run)
    const student = await run.page('student')
    const admin = await run.page('admin')
    const account = await student.request.get('/api/users/me', { headers })
    verify(account.ok(), 'Could not load the student account.')
    const studentId = (await account.json()).user?.id
    verify(studentId, 'Could not identify the signed-in student.')
    const fees = [
      { title: 'Walkthrough outstanding fee ' + run.name, amount: 450, status: 'outstanding' },
      { title: 'Walkthrough settled fee ' + run.name, amount: 650, status: 'paid' },
    ] as const
    for (const fee of fees) {
      const existing = await admin.request.get('/api/academy-fees', {
        headers, params: { 'where[title][equals]': fee.title, 'where[student][equals]': studentId, depth: 0, limit: 1 },
      })
      verify(existing.ok(), 'Could not look up the fee fixture.')
      if ((await existing.json()).docs.length) continue
      const created = await admin.request.post('/api/academy-fees', { headers, data: {
        ...fee, student: studentId, currency: 'INR', dueOn: academyDate(new Date(Date.now() + 7 * 86400_000)),
      } })
      verify(created.ok(), 'Could not create the ' + fee.status + ' fee fixture.')
    }

    const page = await run.visit('/dashboard/fees', 'student')
    for (const fee of fees) {
      const card = page.getByRole('listitem').filter({ has: page.getByText(fee.title, { exact: true }) })
      await expect(card.getByText(fee.status === 'paid' ? /^paid$/i : /^due$/i)).toBeVisible()
      await expect(card.getByText(new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(fee.amount))).toBeVisible()
      await expect(card.getByRole('button', { name: 'Pay fee', exact: true })).toHaveCount(fee.status === 'paid' ? 0 : 1)
    }
    return pass('The student saw ₹450.00 outstanding with a Pay fee action and ₹650.00 marked paid with no payment action. Both were disposable fee records.')
  },
  '23-10': async (run) => {
    requireDisposable(run)
    const guardian = await run.page('guardian')
    const student = await run.page('student')
    const admin = await run.page('admin')
    const accounts = await Promise.all([guardian, student].map(page => page.request.get('/api/users/me', { headers })))
    verify(accounts.every(response => response.ok()), 'Could not identify the Guardian and Student accounts.')
    const [{ user: guardianAccount }, { user: studentAccount }] = await Promise.all(accounts.map(response => response.json()))
    verify(guardianAccount?.id && studentAccount?.id, 'The Guardian and Student must both be signed in.')
    const name = 'Journey student ' + run.name
    const email = 'walkthrough-' + run.name + '-journey@example.invalid'
    const matches = await admin.request.get('/api/users', { headers, params: { 'where[email][equals]': email, depth: 0 } })
    verify(matches.ok(), 'Could not find the connected journey student.')
    const { docs: [learner] } = await matches.json()
    if (!learner) throw new MissingFixture('Run 27-3 with the same fixture name before checking both linked learners.')
    const guardians = new Set<string>(learner.guardians ?? [])
    if (!guardians.has(guardianAccount.id)) {
      const saved = await admin.request.patch('/api/users/' + learner.id, {
        headers, data: { guardians: [...guardians, guardianAccount.id] },
      })
      verify(saved.ok(), 'Admin could not link the guardian to the journey student.')
    }
    await run.visit('/dashboard/guardian', 'guardian')
    for (const label of [name, studentAccount.name]) {
      const switcher = guardian.getByRole('button', { name: label, exact: true })
      await switcher.click()
      await expect(switcher).toHaveAttribute('aria-pressed', 'true')
      const section = guardian.locator('main section').filter({ has: guardian.getByRole('heading', { name: label, exact: true }) })
      await expect(section.getByText('Classes attended', { exact: true })).toBeVisible()
    }
    const unrelated = await run.page('free')
    await unrelated.goto('/dashboard/guardian')
    await expect(unrelated.getByRole('heading', { name: 'Guardian progress reports' })).toHaveCount(0)
    await expect(unrelated.getByRole('link', { name: 'Guardian Reports', exact: true })).toHaveCount(0)
    return pass('One guardian saw separate attendance summaries for both linked learners. An unlinked Student had no reports or navigation link.')
  },
  '24-1': async (run) => {
    const page = await run.visit('/coach', 'coach')
    await expect(page.getByRole('heading', { name: 'Coach Dashboard' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Review Queue \(\d+\)/ })).toHaveAttribute('href', '/coach/reviews')
    await expect(page.getByRole('link', { name: /schedule/i }).first()).toHaveAttribute('href', '/coach/schedule')
    await expect(page.getByText(academySamples.cohort, { exact: true }).first()).toBeVisible()
    return pass('Coach overview displayed the assigned cohort and linked to its schedule and review queue.')
  },
  '24-2': async (run) => {
    requireDisposable(run)
    const page = await run.visit('/coach/students', 'coach')
    const search = page.getByRole('textbox', { name: 'Search student roster' })
    const email = credentials('student').email
    const student = page.getByText(email, { exact: true }).filter({ visible: true })
    await expect(student).toBeVisible()
    const row = student.locator('..')
    const name = (await row.innerText()).split('\n').find(value => value.trim() && value !== email)
    verify(name, 'The roster row did not identify its student.')
    for (const term of [name, email, academySamples.cohort]) {
      await search.fill(term)
      await expect(student).toBeVisible()
      await expect(page.getByText(credentials('free').email, { exact: true })).toHaveCount(0)
    }
    await search.fill('unmatched walkthrough learner')
    await expect(student).toHaveCount(0)
    return pass('The coach found the assigned learner by name, email and cohort. A non-match and the unassigned learner were absent.')
  },
  '24-3': async (run) => {
    const page = await run.visit('/coach/students', 'coach')
    const learner = page.getByText(credentials('student').email, { exact: true }).filter({ visible: true })
    for (const plan of ['All Plans', 'Beginner', 'Intermediate', 'Advanced', 'Free Tier']) {
      await page.getByRole('button', { name: plan, exact: true }).click()
      if (plan === 'All Plans' || plan === 'Advanced') await expect(learner).toBeVisible()
      else await expect(learner).toHaveCount(0)
    }
    return pass('Tested the five roster filters. The Advanced learner appeared under Advanced and All Plans.')
  },
  '24-8': academyChecks['17-4'],
  '24-9': async (run) => {
    requireDisposable(run)
    const coach = await run.visit('/coach/schedule', 'coach')
    await coach.getByRole('button', { name: /^By Branch/ }).click()
    await expect(coach.getByRole('heading', { name: academySamples.branch })).toBeVisible()
    await expect(coach.getByText(academySamples.cohort, { exact: true })).toBeVisible()
    const manager = await run.visit('/coach/schedule', 'manager')
    await expect(manager.getByText(academySamples.cohort, { exact: true })).toHaveCount(0)
    return pass('Assigned coach saw the practice cohort under its branch. The other coach had no access to that cohort.')
  },
  '24-10': academyExtensionChecks['18-5'],
  '24-6': async (run) => {
    requireDisposable(run)
    const assigned = await run.visit('/coach/attendance', 'coach')
    const selection = assigned.getByLabel('Select Batch', { exact: false }).or(assigned.locator('#attendance-batch')).first()
    await expect(selection.locator('option').filter({ hasText: academySamples.cohort })).toHaveCount(1)
    const batchId = await selection.locator('option').filter({ hasText: academySamples.cohort }).getAttribute('value')
    verify(batchId, 'The assigned cohort has no attendance option.')
    const date = academyDate(new Date())
    const student = await run.page('student')
    const { user } = await (await student.request.get('/api/users/me', { headers })).json()
    verify(user?.id, 'The attendance access check needs the seeded learner.')
    const other = await run.visit('/coach/attendance', 'manager')
    await expect(other.locator('#attendance-batch option').filter({ hasText: academySamples.cohort })).toHaveCount(0)
    const response = await other.request.post('/routes/attendance/mark-batch', {
      headers, data: { batchId, sessionDate: date, records: [{ studentId: user.id, status: 'present' }] },
    })
    verify(response.status() === 403, 'The unrelated coach was able to open the unassigned batch for attendance editing.')
    return pass('The assigned cohort appeared for its Coach, stayed absent for the unassigned Coach, and the unassigned save returned 403.')
  },
  '25-2': async (run) => {
    requireDisposable(run)
    const admin = await run.page('admin')
    const page = await run.visit('/coach/reviews', 'coach')
    const student = await run.page('student')
    const coachAccount = await page.request.get('/api/users/me', { headers })
    const studentAccount = await student.request.get('/api/users/me', { headers })
    verify(coachAccount.ok() && studentAccount.ok(), 'Could not load the Coach and Student fixtures.')
    const coachId = (await coachAccount.json()).user?.id
    const studentId = (await studentAccount.json()).user?.id
    verify(coachId && studentId, 'The Coach and Student requests did not have authenticated sessions.')
    const prefix = 'Walkthrough review filters ' + run.name
    const statuses = [
      { value: 'pending', label: 'Pending' },
      { value: 'in-review', label: 'In Progress' },
      { value: 'completed', label: 'Completed' },
    ]
    const ids = []
    for (const status of statuses) {
      const title = prefix + ' ' + status.label
      const existing = await admin.request.get('/api/game-reviews', {
        headers, params: { 'where[requestNote][equals]': title, depth: 0, limit: 1 },
      })
      verify(existing.ok(), 'Could not look up the review fixture.')
      let review = (await existing.json()).docs[0]
      if (!review) {
        const game = await admin.request.post('/api/games', { headers, data: {
          title, white: { name: 'QA White' }, black: { name: 'QA Black' },
          gameType: 'coaching_exercise', pgn: '1. e4 e5 *', result: '*',
        } })
        verify(game.ok(), 'Could not create a game for the review fixture.')
        const created = await admin.request.post('/api/game-reviews', { headers, data: {
          student: studentId, assignedCoach: coachId, game: (await game.json()).doc.id,
          status: status.value, requestNote: title,
        } })
        verify(created.ok(), 'Could not create the ' + status.label + ' review.')
        review = (await created.json()).doc
      }
      ids.push(review.id)
    }

    await run.visit('/coach/reviews', 'coach')
    await page.getByPlaceholder(/search by student/i).fill(prefix)
    for (const [index, label] of ['All', ...statuses.map(status => status.label)].entries()) {
      const filter = page.getByRole('button', { name: new RegExp('^' + label + ' \\(\\d+\\)$') })
      await filter.click()
      await expect(filter).toHaveClass(/bg-primary/)
      const expected = index === 0 ? ids : [ids[index - 1]]
      await expect(page.locator('a[href^="/coach/reviews/"]')).toHaveCount(expected.length)
      for (const id of expected) {
        await expect(page.locator(`a[href="/coach/reviews/${id}"]`)).toBeVisible()
      }
    }
    return pass('Coach All showed all three assigned fixtures. Pending, In Progress, and Completed each showed exactly the matching review.')
  },
  '25-7': tournamentResultCorrection,
  '25-10': academyChecks['17-7'],
  '26-1': async (run) => {
    for (const [role, route] of [['coach', '/coach/ai-tools'], ['admin', '/admin/ai-tools']] as const) {
      const page = await run.visit(route, role)
      await expect(page).toHaveURL(base + route)
      await expect(page.getByRole('heading', { name: /AI Tools/i }).first()).toBeVisible()
      for (const [tool, panel] of [
        [/Course Curriculum Planner/i, /Syllabus Generation Parameters/i],
        [/Student Evaluation & Report/i, /Student Evaluation Details/i],
        [/PGN Annotator & Auditor/i, /PGN|game/i],
        [/Tournament Broadcast Drafter/i, /Event & Broadcast Details/i],
      ] as const) {
        const tab = page.getByRole('button', { name: tool })
        await expect(async () => {
          await tab.click()
          await expect(tab).toHaveAttribute('aria-pressed', 'true', { timeout: 2000 })
        }).toPass({ timeout: 15000 })
        await expect(page.getByRole('heading', { name: panel }).first()).toBeVisible()
      }
    }
    return pass('Both staff roles opened AI Tools inside their own workspace and saw the four tool controls.')
  },
  '27-1': async (run) => {
    const page = await run.visit('/admin', 'admin')
    const links = await adminManagementLinks(page)
    verify(links.length >= 30, 'Admin navigation did not expose the expected management groups.')
    const records: string[] = []
    const empty: string[] = []
    for (const href of links) {
      await followAdminManagementLink(page, href)
      if (!href.startsWith('/admin/collections/')) continue

      const sample = page.locator(`table tbody a[href^="${href}/"]`).first()
      if (!(await sample.count())) {
        await expect(page.getByText(/no (?:results|.+ found)/i).first()).toBeVisible()
        empty.push(href.split('/').at(-1)!)
        continue
      }
      const destination = await sample.getAttribute('href')
      verify(destination, 'The seeded record has no edit destination in ' + href)
      await sample.click()
      await expect(page).toHaveURL(url => url.pathname === destination)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20000 })
      records.push(destination)
    }
    verify(records.length > 0, 'No seeded records were opened in Admin.')
    return pass(`Opened ${links.length} visible Admin management destinations, ${records.length} seeded records, and ${empty.length} empty lists. Every destination stayed inside /admin. Sample record: ${records[0]}.`)
  },
  '27-10': async (run) => {
    requireDisposable(run)
    const inquiry = await inquiries['11-5'](run)
    if (inquiry.outcome !== 'Pass') return inquiry
    const admin = await run.page('admin')
    const id = new URL(admin.url()).pathname.split('/').at(-1)!
    const auditEvents = async () => {
      const response = await admin.request.get('/api/audit-logs', {
        headers, params: { 'where[action][equals]': 'contact_reviewed', 'where[inquiry][equals]': id, depth: 0 },
      })
      verify(response.ok(), 'Could not read the inquiry audit records.')
      return (await response.json()).docs as { id: string; performedBy?: string; inquiry?: string }[]
    }
    const reviewed = admin.locator('#field-read')
    if (!(await auditEvents()).length) {
      if (await reviewed.isChecked()) {
        await reviewed.uncheck()
        await admin.getByRole('button', { name: 'Save', exact: true }).click()
        await expect.poll(async () => (await (await admin.request.get('/api/contact/' + id, { headers })).json()).read)
          .toBe(false)
      }
      await reviewed.check()
      await admin.getByRole('button', { name: 'Save', exact: true }).click()
      await expect.poll(async () => (await auditEvents()).length).toBe(1)
    }

    await admin.reload({ waitUntil: 'domcontentloaded' })
    await expect(reviewed).toBeChecked()
    const [event] = await auditEvents()
    const account = await admin.request.get('/api/users/me', { headers })
    verify(account.ok() && event.performedBy === (await account.json()).user?.id,
      'The audit record could not be attributed to the reviewing Admin.')
    verify(event.inquiry === id, 'Audit record points to a different inquiry.')
    await run.visit('/admin/collections/audit-logs/' + event.id, 'admin')
    await expect(admin.locator('#field-inquiry')).toContainText('Walkthrough ' + run.name)
    const notificationList = await run.visit('/admin/collections/notifications', 'admin')
    await expect(notificationList.locator('h1').first()).toBeVisible()

    const guest = await run.page('guest')
    for (const path of ['/api/contact/' + id, '/api/audit-logs/' + event.id, '/api/notifications']) {
      const response = await guest.request.get(path)
      verify([401, 403, 404].includes(response.status()), 'A private inquiry record was readable as a guest.')
    }
    return pass(`Admin marked inquiry ${id} reviewed and opened its linked audit entry ${event.id}, which identified the reviewing Admin. The notification list opened in Admin. The guest could read none of those private records.`)
  },
  '28-6': academyExtensionChecks['18-12'],
  '28-7': academyExtensionChecks['18-13'],
  '28-8': academyExtensionChecks['18-8'],
  '28-9': async (run) => {
    const route = '/admin/globals/payment-settings'
    const heading = 'Payment & Gateway Settings'
    const admin = await run.visit(route, 'admin')
    await expect(admin.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible()
    for (const role of ['coach', 'student'] as const) {
      const page = await run.page(role)
      await page.goto(route)
      const destination = role === 'coach' ? '/coach' : '/dashboard'
      await expect(page).toHaveURL(url => url.pathname === destination && url.searchParams.get('access') === 'role')
      await expect(page.getByRole('heading', { name: heading, exact: true })).toHaveCount(0)
      const publicConfig = await page.request.get('/api/globals/payment-settings', { headers })
      verify(publicConfig.ok(), 'The public payment configuration was unavailable.')
      const data = await publicConfig.json()
      verify(!('stripeSecretKey' in data) && !('stripeWebhookSecret' in data), 'Non-Admin payment configuration included a private field.')
    }
    return pass('Admin opened Payment & Gateway Settings. Coach and Student were redirected and the public configuration omitted private fields.')
  },
  '28-10': async (run) => {
    const fee = await academyExtensionChecks['18-6'](run)
    if (fee.outcome !== 'Pass') return fee
    const { user } = await (await (await run.page('student')).request.get('/api/users/me', { headers })).json()
    const month = previousAcademyMonth(new Date()).month
    const admin = await run.page('admin')
    const result = await admin.request.get('/api/guardian-reports', { headers, params: {
      'where[student][equals]': user.id, 'where[month][equals]': month, depth: 0,
    } })
    verify(result.ok() && (await result.json()).totalDocs === 1, 'Repeated maintenance left a missing or duplicate report for the period.')
    const guardian = await run.visit('/dashboard/guardian', 'guardian')
    const learner = guardian.getByRole('button', { name: user.name, exact: true })
    if (await learner.isVisible()) await learner.click()
    const report = guardian.locator('main section').filter({ hasText: academySamples.guardianNote })
    await expect(report.getByRole('heading', { name: 'Monthly reports' })).toBeVisible()
    await expect(report.getByText(new Date(month + '-01T00:00:00Z').toLocaleDateString('en-IN', {month:'long', year:'numeric',timeZone:'UTC'}), { exact: true })).toBeVisible()
    return pass(fee.evidence + ' Admin found one report for ' + month + ', and the linked guardian could read it.')
  },
  '28-1': async (run) => {
    const page = await run.visit('/plans', 'free')
    for (const [cycle, amount] of [['Monthly Billing', '₹199'], ['Yearly Billing', '₹999']] as const) {
      await page.getByRole('button', { name: new RegExp(cycle) }).click()
      await expect(page.getByText(amount, { exact: true }).first()).toBeVisible()
      await page.getByRole('button', { name: 'Enroll in Intermediate' }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByText(amount, { exact: true }).first()).toBeVisible()
      await expect(dialog.getByLabel('Payment region')).toHaveValue('india')
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
    return pass('Intermediate priced monthly and yearly at ₹199 and ₹999. Both matching checkout summaries showed India (INR).')
  },
  '29-4': academyChecks['17-1'],
  '29-1': run => sparring(run, 'invite'),
  '29-2': run => sparring(run, 'sync'),
  '29-3': run => sparring(run, 'reconnect'),
  '29-5': chessChecks['2-7'],
  '29-7': async (run) => {
    const page = await run.visit('/fen-converter')
    const input = page.getByLabel('FEN Notation String')
    const board = page.getByTestId('chessboard').first()
    const startingPosition = await board.getAttribute('data-position')
    verify(startingPosition, 'The FEN editor did not show a starting position.')
    await input.fill('invalid walkthrough position')
    await page.getByRole('button', { name: 'Load', exact: true }).click()
    await expect(page.getByRole('alert').filter({ hasText: /Enter a valid FEN/ })).toBeVisible()
    await expect(board).toHaveAttribute('data-position', startingPosition)
    const loaded = await chessChecks['3-2'](run)
    if (loaded.outcome !== 'Pass') return loaded
    const edited = await chessChecks['3-3'](run)
    if (edited.outcome !== 'Pass') return edited
    return pass('A malformed FEN raised an accessible error and kept the board intact. A valid Italian position loaded and Bxf7+ updated its full FEN.')
  },
  '29-10': academyExtensionChecks['18-2'],
  '30-1': async (run) => {
    const visited: string[] = []
    for (const role of ['student', 'guardian', 'coach'] as const) {
      const page = await run.page(role)
      const original = page.viewportSize()!
      const portal = role === 'coach' ? 'Coach' : 'Student'
      const home = role === 'coach' ? '/coach' : '/dashboard'
      try {
        let desktopPaths: string[] = []
        for (const width of [1280, 390]) {
          await page.setViewportSize({ width, height: 900 })
          await run.visit(home, role)
          const menu = page.getByRole('button', { name: portal + ' menu', exact: true })
          const drawer = page.getByRole('dialog', { name: portal === 'Coach' ? 'Coach Panel' : 'Student Dashboard' })
          const nav = page.getByRole('navigation', { name: portal + ' dashboard' }).filter({ visible: true })
          if (width === 390) await menu.click()
          await expect(nav).toBeVisible()
          const paths = await nav.locator(`a[href^="${home}"]`).evaluateAll(elements =>
            elements.map(element => element.getAttribute('href')!))
          verify(paths.length === (role === 'coach' ? 12 : role === 'guardian' ? 8 : 7), portal + ' menu was missing a dashboard tab.')
          if (width === 1280) desktopPaths = paths
          else verify(paths.join() === desktopPaths.join(), portal + ' mobile and desktop destinations differed.')
          for (const path of paths) {
            if (width === 390 && !await drawer.isVisible()) await menu.click()
            await nav.locator(`a[href="${path}"]`).click()
            await expect(page, `${portal} menu at ${width}px did not reach ${path}`).toHaveURL(url => url.pathname === path)
            await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
            if (width === 390) {
              await expect(drawer).toBeHidden()
            } else {
              await expect(nav).toBeVisible()
            }
          }
          visited.push(`${role === 'guardian' ? 'Linked guardian' : portal} ${width}px: ${paths.length}`)
        }
      } finally {
        await page.setViewportSize(original)
      }
    }
    const desktop = await run.visit('/admin', 'admin')
    const browser = desktop.context().browser()
    verify(browser, 'The browser is unavailable for the mobile Admin check.')
    const desktopLinks = await adminManagementLinks(desktop)
    verify(desktopLinks.length >= 30, 'Admin desktop navigation was missing management destinations.')
    for (const link of desktopLinks) await followAdminManagementLink(desktop, link)
    const context = await browser.newContext({ baseURL: base, viewport: { width: 390, height: 900 } })
    try {
      const login = await context.request.post('/api/users/login', { headers, data: credentials('admin') })
      verify(login.ok(), 'Could not initialize the mobile Admin session.')
      const admin = await context.newPage()
      admin.setDefaultTimeout(20000)
      await open(admin, '/admin')
      const mobileLinks = await adminManagementLinks(admin)
      verify(mobileLinks.join() === desktopLinks.join(), 'Admin mobile and desktop destinations differed.')
      for (const link of mobileLinks) await followAdminManagementLink(admin, link)
    } finally {
      await context.close()
    }
    return pass(`${visited.join('; ')}; Admin 1280px and 390px: ${desktopLinks.length} management destinations each. Every internal menu link opened inside its own portal.`)
  },
  '30-3': async (run) => {
    const result = await portalChecks['20-4'](run)
    if (result.outcome !== 'Pass') return result
    const scoped = await portalChecks['21-5'](run)
    if (scoped.outcome !== 'Pass') return scoped
    const publicPages = await portalChecks['19-2'](run)
    if (publicPages.outcome !== 'Pass') return publicPages
    return pass('The six cross-role page attempts redirected correctly, fee checkout refused the Coach account, and all roles retained public browsing.')
  },
  '30-2': async (run) => {
    const browser = (await run.page()).context().browser()
    verify(browser, 'A fresh browser context is required to verify sign-in and sign-out.')
    const context = await browser.newContext({ baseURL: base })
    try {
      const page = await context.newPage()
      await page.goto('/dashboard/fees?payment=processing')
      await expect(page).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('redirect') === '/dashboard/fees?payment=processing')
      const student = credentials('student')
      await page.getByLabel(/email/i).first().fill(student.email)
      await page.locator('input[type=password]').fill(student.password)
      await page.getByRole('button', { name: /sign in to account/i }).click()
      await expect(page).toHaveURL(base + '/dashboard/fees?payment=processing', { timeout: 20000 })
      await page.getByRole('link', { name: 'Overview', exact: true }).filter({ visible: true }).click()
      await expect(page).toHaveURL(base + '/dashboard')
      await page.getByRole('button', { name: 'Sign out' }).click()
      await expect(page).toHaveURL(base + '/login', { timeout: 20000 })
      await page.goBack()
      await expect(page.getByRole('heading', { name: 'Academy Fees', exact: true })).toHaveCount(0)
      await page.goto('/dashboard/fees')
      await expect(page).toHaveURL(url => url.pathname === '/login')
      return pass('Guest resumed the fee return with its query. After sign-out, Back did not expose the fee page, and a direct visit required sign-in.')
    } finally {
      await context.close()
    }
  },
  '30-4': async (run) => {
    for (const id of ['21-1', '21-2', '21-5']) {
      const result = await portalChecks[id](run)
      if (result.outcome !== 'Pass') return result
    }
    return pass('Separate Student accounts verified ownership of booking, classrooms, quiz and fee records.')
  },
  '30-7': async (run) => {
    const page = await run.visit('/dashboard/attendance', 'student')
    await page.bringToFront()
    const trigger = page.getByRole('button', { name: 'Request leave' })
    await trigger.focus()
    await expect(trigger).toBeFocused()
    await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Request planned leave' })
    await expect(dialog, 'Enter did not open the named leave dialog.').toBeVisible()
    for (const label of ['Batch', 'Leave date', 'Reason for absence']) {
      await expect(dialog.getByLabel(label)).toBeVisible()
    }
    for (let i = 0; i < 9; i++) {
      await page.keyboard.press('Tab')
      verify(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')), 'Tab left the active leave dialog.')
    }
    await page.keyboard.press('Escape')
    await expect(dialog, 'Escape did not dismiss the leave dialog.').toBeHidden()
    await expect(trigger).toBeFocused()
    return pass('Keyboard opened and cancelled the named leave dialog. The three form labels were available, focus stayed inside and returned to the trigger.')
  },
  '30-8': async (run) => {
    for (const [role, route] of [['guest', '/'], ['student', '/dashboard/book-session'], ['coach', '/coach/attendance'], ['admin', '/admin/collections/users']] as const) {
      const page = await run.page(role)
      const original = page.viewportSize()!
      try {
        for (const width of [390, 320]) {
          await page.setViewportSize({ width, height: 900 })
          await open(page, route)
          await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
          verify(!overflow, `${route} overflows at ${width}px.`)
        }
      } finally {
        await page.setViewportSize(original)
      }
    }
    return pass('Public Home, Student Booking, Coach Attendance and Admin Users fit at both 390px and 320px.')
  },
  '30-9': async (run) => {
    const page = await run.page()
    const index = await page.request.get('/sitemap.xml')
    if (!index.ok()) throw new MissingFixture('Generate the disposable app sitemap before this check.')
    const text = await index.text()
    const entries = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, location]) => new URL(location))
    const indexed = entries(text)
    verify(indexed.length > 0, 'The sitemap contains no locations.')
    const origin = new URL(index.url()).origin
    if (!indexed.every(url => url.origin === origin)) {
      throw new MissingFixture('Generate the sitemap for the active browser target. The current sitemap index belongs to another origin.')
    }
    const pages = indexed.filter(url => !url.pathname.endsWith('.xml'))
    for (const url of indexed.filter(url => url.pathname.endsWith('.xml'))) {
      const child = await page.request.get(url.pathname)
      verify(child.ok(), 'Sitemap failed at ' + url.pathname)
      pages.push(...entries(await child.text()))
    }
    verify(pages.every(url => url.origin === origin), 'Child sitemap uses a different domain.')
    verify(pages.some(url => url.pathname === '/puzzles'), 'The published puzzles page was missing.')
    verify(!pages.some(url => /^\/(admin|dashboard|coach|test-guide|quizzes|classrooms|book-session|fees|guardian|attendance|play|games|tournaments)(\/|$)/.test(url.pathname)),
      'A private portal or retired private alias was listed in the public sitemap.')
    return pass('The indexed sitemap included public puzzles and excluded portals, private aliases and the test guide.')
  },
  '30-10': async (run) => {
    const page = await run.page()
    const browser = page.context().browser()
    verify(browser, 'The walkthrough browser is unavailable.')
    const isolated = await browser.newContext({ baseURL: guideOrigin })
    try {
      const guide = await isolated.newPage()
      await open(guide, '/test-guide/index.html')
      await guide.locator('#module-search').fill('leave requests survive reload')
      await expect(guide.locator('#step-mod-23')).toBeVisible()
      await expect(guide.locator('#step-mod-24')).toBeHidden()
      const expectedIds = await guide.locator('input.step-subcheck').evaluateAll(inputs =>
        inputs.map(input => input.id.replace(/^chk-/, '')).sort())
      await open(guide, '/test-guide/session?step=30-10')
      const evidence = 'Isolated guide regression check.'
      await guide.getByLabel('Observed result').fill(evidence)
      await guide.getByRole('button', { name: /Save (and continue|final check)/ }).click()
      await expect(guide.getByRole('status').filter({ hasText: 'Saved check 30-10.' })).toBeVisible()
      await open(guide, '/test-guide/session?step=30-10')
      await expect(guide.getByLabel('Observed result')).toHaveValue(evidence)
      const downloaded = guide.waitForEvent('download')
      await guide.getByRole('button', { name: 'Download JSON report' }).click()
      const file = await (await downloaded).path()
      verify(file, 'The guide report could not be read.')
      const rows = JSON.parse(await readFile(file, 'utf8'))
      verify(JSON.stringify(rows.map((row: { id: string }) => row.id).sort()) === JSON.stringify(expectedIds) &&
        rows.find((row: { id: string }) => row.id === '30-10')?.evidence === evidence,
        'The export did not include all guide check IDs and the saved evidence.')
      return pass(`Search matched the Student module. Check 30-10 survived reload and was exported with all ${expectedIds.length} IDs.`)
    } finally {
      await isolated.close()
    }
  },
}
