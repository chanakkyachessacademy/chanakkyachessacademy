import { expect as playwrightExpect } from '@playwright/test'
import type { Page } from 'playwright'
import { academySamples } from './academy-fixtures'
import { extensionSamples } from './academy-extension-samples'
import { portalSamples } from './portal-fixtures'
import { base, blocked, credentials, MissingFixture, pass, verify, type Check, type Run } from './context'

const roles = ['student', 'coach', 'admin'] as const
const expect = playwrightExpect.configure({ timeout: 20_000 })
const home = { student: '/dashboard', coach: '/coach', admin: '/management' } as const
const entry = { student: '/dashboard/fees', coach: '/coach/schedule', admin: '/admin/branch-schedules' } as const
const wrongRole = 'This page is available to a different account role.'
const publicPages = ['/', '/courses', '/video-classes', '/branches', '/puzzles', '/events', '/plans', '/contact', '/privacy', '/terms']
const requestHeaders = { Origin: base }

async function onPath(page: Page, path: string) {
  await expect(page, 'Expected to reach ' + path).toHaveURL((url) => url.pathname === path)
}

async function publicPage(page: Page, route: string) {
  const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 60000 })
  verify(response?.ok(), 'Public page ' + route + ' did not return a successful response.')
  verify(new URL(page.url()).pathname === route, 'Expected ' + route + ', got ' + page.url())
  await expect(page.getByRole('heading', { level: ['/branches','/plans'].includes(route) ? 2 : 1 }).first(), 'Public page heading at ' + route).toBeVisible()
}

async function navigate(page: Page, route: string) {
  try {
    return await page.goto(route, { waitUntil: 'commit', timeout: 90_000 })
  } catch (error) {
    if (!(error instanceof Error) || !/ERR_ABORTED|interrupted by another navigation|Timeout/.test(error.message)) throw error
    return page.goto(route, { waitUntil: 'commit', timeout: 90_000 })
  }
}

async function openDashboard(page: Page, route: string) {
  await navigate(page, route)
  await onPath(page, route)
}

async function recordId(run: Run, collection: string, field: string, value: string) {
  const admin = await run.page('admin')
  const response = await admin.request.get('/api/' + collection, {
    headers: requestHeaders, params: { ['where[' + field + '][equals]']: value, depth: 0, limit: 1 },
  })
  verify(response.ok(), 'Could not read the sample ' + collection + ' as admin.')
  const id = (await response.json()).docs[0]?.id as string | undefined
  if (!id) throw new MissingFixture('Seed the sample ' + collection + ' for this check.')
  return id
}

async function freshPage(run: Run, task: (page: Page) => Promise<void>) {
  const browser = (await run.page()).context().browser()
  verify(browser, 'The walkthrough browser is unavailable.')
  const context = await browser.newContext({ baseURL: base })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(60_000)
    await task(page)
  } finally { await context.close() }
}

function fixture(flag: 'DISPOSABLE_DATA' | 'EXTENDED_ACADEMY', check: Check): Check {
  return (run) => run.fixtures.has(flag) ? check(run) : Promise.resolve(blocked('Requires the ' + flag.toLowerCase() + ' fixture.'))
}

export const portalChecks: Record<string, Check> = {
  '19-1': async (run) => {
    const page = await run.page()
    for (const route of publicPages) await publicPage(page, route)
    return pass('A guest opened all ten public pages and saw a page heading at each original URL.')
  },
  '19-2': async (run) => {
    for (const role of roles) {
      const page = await run.page(role)
      for (const path of ['/courses', '/video-classes', '/tournaments']) await publicPage(page, path)
    }
    return pass('Student, Coach, and Admin each opened the course, video, and tournament catalogs.')
  },
  '19-3': async (run) => {
    for (const role of roles) {
      const page = await run.page(role)
      const original = page.viewportSize()!
      try {
        for (const width of [1600, 390]) {
          await page.setViewportSize({ width, height: original.height })
          await run.visit('/', role)
          await page.getByRole('button', { name: width === 390 ? 'Open navigation menu' : 'Account menu' }).click()
          const links = page.getByRole('link', { name: 'My Dashboard', exact: true }).filter({ visible: true })
          await expect(links).toHaveCount(1)
          await expect(links).toHaveAttribute('href', home[role])
        }
      } finally { await page.setViewportSize(original) }
    }
    return pass('At 1600 px and 390 px, each role saw one My Dashboard entry pointing to its own portal.')
  },
  '19-4': fixture('DISPOSABLE_DATA', async (run) => {
    const admin = await run.page('admin')
    const name = 'Paid tournament roles · ' + run.name + ' ' + Date.now()
    const response = await admin.request.post('/api/tournaments', {
      headers: requestHeaders,
      data: { name, category: 'student_tournament', registrationOpen: true, entryFee: 500 },
    })
    verify(response.ok(), 'Could not create an open paid tournament for the role check.')
    const { doc } = await response.json()
    const tournament = '/tournaments/' + doc.slug
    for (const role of ['guest', ...roles] as const) {
      const page = await run.visit(tournament, role)
      await onPath(page, tournament)
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Register and pay' })).toHaveCount(role === 'student' ? 1 : 0)
      await expect(page.getByRole('link', { name: 'Sign in to register and pay' })).toHaveCount(role === 'guest' ? 1 : 0)
    }
    return pass('All four roles saw the same tournament detail. The student saw checkout, the guest saw sign-in, and staff saw neither control.')
  }),
  '20-1': async (run) => {
    const page = await run.page('student')
    for (const path of ['/dashboard', '/dashboard/attendance', '/dashboard/classrooms', '/dashboard/quizzes', '/dashboard/certificates', '/dashboard/fees']) {
      await openDashboard(page, path)
      await expect(page.getByRole('navigation', { name: 'Student dashboard' }).filter({ visible: true })).toBeVisible()
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    }
    return pass('Six student routes opened with the Student Dashboard navigation visible.')
  },
  '20-2': async (run) => {
    const page = await run.page('coach')
    for (const pageName of ['', '/students', '/attendance', '/classrooms', '/reviews', '/schedule', '/tournaments', '/exhibitions', '/ai-tools']) {
      const path = '/coach' + pageName
      await openDashboard(page, path)
      await expect(page.getByRole('navigation', { name: 'Coach dashboard' }).filter({ visible: true })).toBeVisible()
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    }
    return pass('All nine coach routes opened inside the Coach Dashboard and kept its navigation visible.')
  },
  '20-3': async (run) => {
    const page = await run.page('admin')
    for (const [suffix, heading] of [['', 'Admin Dashboard'], ['/branch-schedules', 'Manage branch schedules'], ['/exhibitions', 'Simultaneous exhibitions'], ['/tournament-pairings', 'Tournament pairings'], ['/ai-tools', 'Admin AI Tools']]) {
      await openDashboard(page, '/admin' + suffix)
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    }
    await openDashboard(page, '/admin/collections/users')
    return pass('Admin Dashboard, Users, Branch Schedules, Exhibitions, Tournament Pairings, and Admin AI Tools opened in Payload.')
  },
  '20-4': async (run) => {
    for (const role of roles) for (const other of roles.filter(candidate => candidate !== role)) {
      const page = await run.page(role)
      await navigate(page, entry[other])
      await expect(page).toHaveURL(url => url.pathname === home[role] && url.searchParams.get('access') === 'role')
      await expect(page.getByRole('status').filter({ hasText: wrongRole })).toBeVisible()
    }
    return pass('All six cross-role links returned to the signed-in role’s home and displayed the access notice.')
  },
  '20-5': async (run) => {
    for (const role of roles) await freshPage(run, async (page) => {
      const target = entry[role] + (role === 'student' ? '?payment=processing' : '')
      await navigate(page, target)
      const login = role === 'student' ? '/login' : role === 'coach' ? '/coach/sign-in' : '/admin/login'
      await expect(page).toHaveURL(url => url.pathname === login && url.searchParams.get('redirect') === target)
      const loginData = credentials(role)
      await page.locator('input[type="email"], input[name="email"]').first().fill(loginData.email)
      await page.locator('input[type="password"]').first().fill(loginData.password)
      await page.locator('button[type="submit"]').first().click()
      await expect(page, 'Return after ' + role + ' sign-in').toHaveURL(base + target, { timeout: 60_000 })
    })
    return pass('Guest student, coach, and admin deep links reached their own sign-in forms and resumed after authentication, including the student payment query.')
  },
  '20-6': async (run) => {
    const student = await run.page('student')
    for (const path of ['attendance', 'classrooms', 'quizzes', 'book-session', 'fees']) {
      await navigate(student, '/' + path)
      await onPath(student, '/dashboard/' + path)
    }
    for (const [legacy, role, destination] of [
      ['/guardian', 'guardian', '/dashboard/guardian'], ['/classrooms', 'coach', '/coach/classrooms'],
      ['/attendance', 'coach', '/coach/attendance'], ['/classrooms', 'admin', '/admin/collections/classrooms'],
    ] as const) {
      const page = await run.page(role)
      await navigate(page, legacy)
      await onPath(page, destination)
    }
    return pass('Legacy student, guardian, coach, and admin bookmarks resolved to their current portal URLs.')
  },
  '20-7': fixture('DISPOSABLE_DATA', async (run) => {
    for (const { email, password, home: destination } of portalSamples.multiple) await freshPage(run, async (page) => {
      const response = await page.request.post('/api/users/login', { headers: { Origin: base }, data: { email, password } })
      if (!response.ok()) throw new MissingFixture('Seed the multi-role walkthrough accounts.')
      await navigate(page, '/login')
      await onPath(page, destination)
      const wrong = destination === '/management' ? '/coach/students' : '/dashboard/fees'
      await navigate(page, wrong)
      await expect(page).toHaveURL(base + destination + '?access=role')
    })
    return pass('Admin won over Coach and Student, and Coach won over Student. Both accounts were redirected away from a lower-priority portal.')
  }),
  '21-1': fixture('DISPOSABLE_DATA', async (run) => {
    const id = await recordId(run, 'one-on-one-sessions', 'studentGoals', portalSamples.booking)
    const route = '/dashboard/book-session/confirmation?sessionId=' + id + '&topic=Forged+topic'
    const owner = await run.visit(route, 'student')
    await expect(owner.getByText(portalSamples.booking, { exact: true })).toBeVisible()
    await expect(owner.getByText('Forged topic')).toHaveCount(0)
    const other = await run.visit(route, 'free')
    await expect(other.getByText(portalSamples.booking, { exact: true })).toHaveCount(0)
    const denied = await other.request.get(`/api/one-on-one-sessions/${id}`, { headers: requestHeaders })
    verify([403, 404].includes(denied.status()), 'The booking API revealed another student’s record.')
    return pass('The owner saw the stored topic, the forged query was ignored, and another student received HTTP ' + denied.status() + ' from the booking API.')
  }),
  '21-2': fixture('DISPOSABLE_DATA', async (run) => {
    const denied: string[] = []
    for (const [collection, title] of [['classrooms', academySamples.classroom], ['quizzes', academySamples.quiz]]) {
      const id = await recordId(run, collection, 'title', title)
      const path = `/dashboard/${collection}/${id}`
      await expect((await run.visit(path, 'student')).getByRole('heading', { name: title, exact: true })).toBeVisible()
      const outsider = await run.visit(path, 'free')
      await expect(outsider.getByRole('heading', { name: title, exact: true })).toHaveCount(0)
      const api = await outsider.request.get(`/api/${collection}/${id}`, { headers: requestHeaders })
      verify([403, 404].includes(api.status()), 'The unenrolled account could read the ' + collection + ' record.')
      denied.push(collection + ' returned ' + api.status())
    }
    return pass('The enrolled student opened both records. Neither page exposed the records to the unenrolled student. API: ' + denied.join(', ') + '.')
  }),
  '21-3': fixture('DISPOSABLE_DATA', async (run) => {
    const student = await run.page('student')
    const { user } = await (await student.request.get('/api/users/me', { headers: requestHeaders })).json()
    verify(user?.name, 'The linked learner fixture needs a display name.')
    const linked = await run.visit('/dashboard/guardian', 'guardian')
    const learner = linked.getByRole('button', { name: user.name, exact: true })
    if (await learner.isVisible()) await learner.click()
    await expect(linked.getByText(academySamples.guardianNote, { exact: true })).toBeVisible()
    await expect(linked.getByRole('link', { name: 'Guardian Reports', exact: true }).filter({ visible: true })).toBeVisible()
    const other = await run.visit('/dashboard/guardian', 'free')
    await expect(other.getByText(academySamples.guardianNote)).toHaveCount(0)
    await run.visit('/dashboard', 'free')
    await expect(other.getByRole('navigation', { name: 'Student dashboard' }).getByRole('link', { name: 'Guardian Reports', exact: true })).toHaveCount(0)
    return pass('The linked guardian saw the report and menu link. The unlinked account saw neither.')
  }),
  '21-4': fixture('EXTENDED_ACADEMY', async (run) => {
    const manager = await run.page('manager')
    await openDashboard(manager, '/coach/schedule/branches')
    await expect(manager.getByRole('heading', { name: academySamples.branch, exact: true })).toBeVisible()
    await expect(manager.getByRole('heading', { name: extensionSamples.secondBranch, exact: true })).toHaveCount(0)
    const id = await recordId(run, 'batches', 'name', extensionSamples.secondCohort)
    const denied = await manager.request.patch(`/api/batches/${id}`, { headers: requestHeaders, data: { endsAtLocal: '14:01' } })
    verify([403, 404].includes(denied.status()), 'The branch manager could update an unassigned batch.')
    const admin = await run.page('admin')
    await openDashboard(admin, '/admin/branch-schedules')
    for (const name of [academySamples.branch, extensionSamples.secondBranch]) await expect(admin.getByRole('heading', { name, exact: true })).toBeVisible()
    return pass('The manager saw their assigned branch only. The unassigned write returned HTTP ' + denied.status() + '. Admin saw both branches.')
  }),
  '21-5': fixture('DISPOSABLE_DATA', async (run) => {
    const student = await run.visit('/fees?payment=processing', 'student')
    await expect(student).toHaveURL(base + '/dashboard/fees?payment=processing')
    await expect(student.getByRole('status').filter({ hasText: 'Payment status updates' })).toBeVisible()
    await expect(student.getByText(academySamples.fee, { exact: true })).toBeVisible()
    const other = await run.visit('/dashboard/fees', 'free')
    await expect(other.getByText(academySamples.fee, { exact: true })).toHaveCount(0)
    const fee = await recordId(run, 'academy-fees', 'title', academySamples.fee)
    const privateRecord = await other.request.get('/api/academy-fees/' + fee, { headers: requestHeaders })
    verify([403, 404].includes(privateRecord.status()), 'The API exposed another student’s fee.')
    const coach = await run.page('coach')
    const denied = await coach.request.post('/api/academy/checkout', { headers: requestHeaders, data: { kind: 'fee', id: fee } })
    verify(denied.status() === 403, 'The checkout API accepted a coach account.')
    return pass('The legacy payment return preserved the processing status, the fee was visible only to its student, and coach checkout returned 403.')
  }),
  '21-6': fixture('DISPOSABLE_DATA', async (run) => {
    const host = await run.visit('/coach/exhibitions', 'coach')
    const link = await host.getByRole('link', { name: portalSamples.exhibition }).getAttribute('href')
    verify(link, 'The coach’s exhibition fixture is unavailable.')
    const path = `/play/simuls/${link.split('/').at(-1)}/${portalSamples.board}`
    const endpoint = path.replace('/play/', '/api/')
    const student = await run.visit(path, 'student')
    await expect(student.getByRole('heading', { name: 'Simultaneous exhibition board' })).toBeVisible()
    const initialSeat = await student.request.get(endpoint, { headers: requestHeaders })
    verify(initialSeat.ok(), 'The student could not read the invited board.')
    if ((await initialSeat.json()).canJoin) {
      const response = student.waitForResponse(res => new URL(res.url()).pathname === endpoint && res.request().method() === 'POST')
      await student.getByRole('button', { name: 'Join board' }).click()
      verify((await response).ok(), 'The student could not join the board from the invitation.')
    }
    await student.reload()
    const resumed = await student.request.get(endpoint, { headers: requestHeaders })
    verify(resumed.ok() && (await resumed.json()).side === 'black', 'The occupied seat did not persist after reload.')
    const outsider = await run.page('free')
    verify((await outsider.request.get(endpoint, { headers: requestHeaders })).status() === 404, 'Another student could read the occupied board.')
    return pass('The invite granted the student a seat, the seat survived reload, and another student received 404.')
  }),
}
