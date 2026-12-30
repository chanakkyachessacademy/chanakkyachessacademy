import { checkCourses } from './check-courses'
import { chromium, webkit, expect, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { localTestPersonas } from '../../src/lib/qa-personas'
const title = 'QA Live ' + Date.now()
const passed: string[] = []
function pass(check: string) {
  console.log(check)
  passed.push(check)
}
const baseURL = 'http://localhost:3138'
const browsers = [await chromium.launch(), await webkit.launch()]
const [coach, student] = await Promise.all(
  browsers.map(async (b) => (await b.newContext({ baseURL })).newPage()),
)
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const see = async (p: Page, text: string) =>
  p.getByText(text, { exact: true }).first().waitFor({ timeout: 120000 })
async function login(page: Page, role: 'coach' | 'student') {
  const persona = localTestPersonas.find((p) => p.role === role)!
  page.setDefaultTimeout(90000)
  page.on('pageerror', (err) => console.log('Browser error', err.message.slice(0, 180)))
  // Keep Next development hot reloads from interrupting an active classroom test.
  await page.routeWebSocket('**/_next/webpack-hmr*', () => {})
  if (process.env.QA_CLASSROOM_API_LOGIN === '1') {
    const res = await page.request.post('/api/users/login', {
      data: { email: persona.email, password: persona.password },
      headers: { Origin: baseURL },
      timeout: 150000,
    })
    expect(res.status()).toBe(200)
    await page.goto(persona.route + '/classrooms', {
      waitUntil: 'domcontentloaded',
      timeout: 150000,
    })
    await page.getByRole('heading', { name: 'Live classrooms', exact: true }).first().waitFor()
    pass(role + ' logged in with browser session API')
    return
  }
  console.log(role, 'opening login')
  await page.goto('/login?redirect=' + persona.route + '/classrooms', {
    waitUntil: 'domcontentloaded',
    timeout: 150000,
  })
  const email = page.locator('input[type=email]')
  await expect(email)
    .toBeEnabled({ timeout: 20000 })
    .catch(async () => {
      await page.reload()
    })
  await email.fill(persona.email)
  await page.locator('input[type=password]').fill(persona.password)
  console.log(role, 'signing in')
  const response = page.waitForResponse(
    (r) => r.url().endsWith('/api/users/login') && r.request().method() === 'POST',
  )
  await btn(page, 'Sign In to Account').click()
  expect((await response).ok()).toBeTruthy()
  console.log(role, 'authenticated')
  await page.waitForURL((u) => u.pathname === persona.route + '/classrooms', {
    timeout: 110000,
    waitUntil: 'commit',
  })
  await page.getByRole('heading', { name: 'Live classrooms', exact: true }).first().waitFor()
  pass(role + ' logged in')
}
try {
  await login(coach, 'coach')
  await login(student, 'student')
  const createLink = coach.getByRole('link', { name: 'Create classroom' })
  const createURL = await createLink.getAttribute('href')
  expect(createURL).toBe('/coach/classrooms/new')
  await coach.goto(createURL!, { waitUntil: 'domcontentloaded', timeout: 120000 })
  // A summary update confirms the interactive form is ready before filling controlled inputs.
  await expect(async () => {
    await coach.getByText('Schedule for later', { exact: true }).click()
    await expect(btn(coach, 'Schedule classroom')).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await coach.getByText('Right now', { exact: true }).click()
  await coach.getByLabel('Classroom title').fill(title)
  await coach.locator('#classroom-batch').selectOption({ label: process.env.QA_BATCH || 'Walkthrough practice cohort' })
  await coach.getByLabel('Meeting link').fill('https://meet.google.com/abc-defg-hij')
  await btn(coach, 'Start now').click()
  await coach.getByText('Teaching board', { exact: true }).waitFor()
  pass('Class created')
  const id = coach.url().split('/').pop()
  const api = '/api/classrooms/' + id + '/board'
  const roomTab = student.context()
  await student
    .goto('/dashboard/classrooms/' + id, { waitUntil: 'domcontentloaded' })
    .catch(async (err) => {
      if (!String(err).includes('interrupted by another navigation')) throw err
      await student.goto('/dashboard/classrooms/' + id)
    })
  await see(student, 'Attendance recorded')
  await see(coach, '1 attended')
  await student.reload({ waitUntil: 'domcontentloaded' })
  await see(student, 'Attendance recorded')
  await see(coach, '1 attended')
  pass('Attendance survives reload')
  const headers = { Origin: baseURL }
  const state = async (page: Page) => (await page.request.get(api, { headers })).json()
  expect((await student.request.patch(api, { headers, data: { move: 'e4' } })).status()).toBe(403)
  if (process.env.QA_ACADEMY_COURSES === '1') {
    await checkCourses(coach, student)
    pass('Curriculum sync, storage and recovery')
  }
  await expect(coach.getByText(/Lesson plans ·/)).toBeVisible()
  await coach.getByText(/Lesson plans ·/).click()
  await btn(coach, 'Add current position').click()
  await coach.getByLabel('Private notes').fill('Coach private test')
  await coach.getByLabel('Plan title').fill('Saturday tactics')
  await coach.reload()
  await coach.getByText(/Lesson plans · 1 steps/).click({ timeout: 20000 })
  await expect(coach.getByLabel('Private notes')).toHaveValue('Coach private test')
  expect(JSON.stringify(await state(student))).not.toContain('Coach private test')
  await btn(student, 'Raise hand').click()
  await coach.getByRole('button', { name: /Raise hand · Dismiss/ }).click({ timeout: 20000 })
  await expect(btn(student, 'Raise hand')).toHaveAttribute('aria-pressed', 'false', {
    timeout: 20000,
  })
  await coach.getByLabel('Student view').selectOption('blind')
  await see(student, 'Blindfold')
  await coach.getByLabel('Student view').selectOption('normal')
  await expect(student.getByText('Blindfold', { exact: true })).toHaveCount(0, { timeout: 20000 })
  pass('Private lesson persistence, feedback and blindfold reveal')
  await coach.getByLabel('Give board to').selectOption({ label: 'Aarav Mehta' })
  await student.getByLabel('Your move').fill('e4')
  await btn(student, 'Play move').click()
  await expect.poll(async () => (await state(coach)).fen, { timeout: 20000 }).toContain(' b ')
  await btn(coach, 'Take back board').click()
  await expect(coach.locator('[data-position]').first()).toHaveAttribute('data-position', / b /, {
    timeout: 20000,
  })
  await btn(student, 'Play move').waitFor({ state: 'hidden' })
  expect((await student.request.patch(api, { headers, data: { move: 'e5' } })).status()).toBe(403)
  pass('Board delegation, student move and revocation')
  await coach.getByLabel('Time limit').selectOption('60')
  await coach.getByLabel('Best move').fill('e5')
  await btn(coach, 'Start puzzle').click()
  await btn(student, 'Submit answer').waitFor({ timeout: 20000 })
  const first = (await state(student)).lesson.round
  expect(first.solution).toBeUndefined()
  expect((await state(student)).lesson.standings).toEqual([])
  await student.getByLabel('Your move').fill('e5')
  await btn(student, 'Submit answer').click()
  await see(student, '10 points · Rank 1 of 1')
  expect(
    (
      await student.request.post(api, {
        headers,
        data: { action: 'answer', round: first.id, move: 'e5' },
      })
    ).status(),
  ).toBe(409)
  await see(coach, '✓ e5 · 10 pts')
  await btn(coach, 'End puzzle').click()
  await btn(coach, 'Assign unfinished puzzle').click()
  await see(coach, 'Homework assigned to 0 students')
  pass('Private answer, duplicate prevention, correct score and solved exclusion')
  await coach.getByLabel('Time limit').selectOption('15')
  await coach.getByLabel('Best move').fill('c5')
  await btn(coach, 'Start puzzle').click()
  await btn(student, 'Submit answer').waitFor({ timeout: 20000 })
  await student.getByLabel('Your move').fill('d5')
  await btn(student, 'Submit answer').click()
  await see(student, 'Answer recorded · 0 points (d5)')
  await see(student, 'Puzzle ended · Best move c5')
  await btn(coach, 'Assign unfinished puzzle').click()
  await see(coach, 'Homework assigned to 1 student')
  pass('Countdown, incorrect answer and homework delivery')
  const dashboard = await roomTab.newPage()
  await dashboard.goto('/dashboard', { timeout: 180000, waitUntil: 'domcontentloaded' })
  await see(dashboard, 'Class puzzle · ' + title)
  pass('Homework visible on student dashboard')
  await dashboard.close()
  await student.bringToFront()
  await coach.getByLabel('Control mode').selectOption('w')
  await coach.getByLabel('Give board to').selectOption({ label: 'Aarav Mehta' })
  await expect(btn(coach, 'Take back board')).toBeVisible({ timeout: 10000 })
  const latest = await state(student)
  expect(
    (
      await student.request.patch(api, {
        headers,
        data: { move: 'e5', updatedAt: latest.updatedAt },
      })
    ).status(),
  ).toBe(403)
  await btn(coach, 'Take back board').click()
  await coach.getByLabel('Control mode').selectOption('once')
  await coach.getByLabel('Give board to').selectOption({ label: 'Aarav Mehta' })
  await student.getByLabel('Your move').fill('e5')
  await btn(student, 'Play move').click()
  await expect
    .poll(async () => (await state(coach)).lesson.control, { timeout: 15000 })
    .toBeUndefined()
  await expect.poll(async () => (await state(coach)).fen).toContain(' w ')
  pass('Colour restriction and automatic one-move revocation')
  await expect(btn(coach, 'Take back board')).toHaveCount(0, { timeout: 20000 })
  const plans = coach.getByText(/Lesson plans ·/)
  if (!(await btn(coach, 'Load class replay').isVisible())) await plans.click()
  console.log('Opening replay')
  await btn(coach, 'Load class replay').click({ timeout: 10000 })
  await coach.getByLabel('Replay position').selectOption('0', { timeout: 15000 })
  await btn(coach, 'Share preview').click()
  await expect.poll(async () => (await state(student)).fen).toContain('rnbqkbnr/pppppppp')
  await coach.getByLabel('Time limit').selectOption('120')
  await coach.getByLabel('Best move').fill('e4 e5 | d4 d5')
  await btn(coach, 'Start puzzle').click()
  await btn(student, 'Submit answer').waitFor({ timeout: 20000 })
  await student.getByLabel('Your move').fill('d2d4 d5')
  await expect(btn(student, 'Submit answer')).toBeEnabled()
  await btn(student, 'Submit answer').click()
  await expect(student.getByText('20 points · Rank 1 of 1', { exact: true })).toBeVisible({
    timeout: 12000,
  })
  await btn(coach, 'End puzzle').click()
  console.log('Opening multiple choice')
  await coach.getByLabel('Question type').selectOption('choice')
  await coach.getByLabel('Question', { exact: true }).fill('Which piece jumps?')
  await coach.getByLabel('Choices').fill('Bishop\nKnight')
  await coach.getByLabel('Correct choice').selectOption('Knight')
  await btn(coach, 'Start puzzle').click()
  await student.getByLabel('Your answer').selectOption('Knight')
  await expect(btn(student, 'Submit answer')).toBeEnabled()
  await btn(student, 'Submit answer').click()
  await see(student, '30 points · Rank 1 of 1')
  await btn(coach, 'End puzzle').click()
  pass('Replay, multiple lines and multiple choice')
  await coach.getByText('Class recap and homework').click()
  await coach.getByLabel('Shared recap').fill('Review your Sicilian defence')
  await btn(coach, 'Publish recap').click()
  await see(coach, 'Recap published')
  await btn(coach, 'Update recap').click()
  const reports = await student.context().newPage()
  await reports.goto('/dashboard/classrooms', { waitUntil: 'domcontentloaded' })
  await reports.locator('summary').filter({ hasText: title }).click()
  await see(reports, 'Review your Sicilian defence')
  await expect(reports.locator('summary').filter({ hasText: title })).toHaveCount(1)
  await reports.close()
  pass('Published recap and idempotent update')
  for (const width of [390, 768, 1440]) {
    for (const page of [coach, student]) {
      await page.setViewportSize({ width, height: 860 })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBeTruthy()
    }
  }
  pass('Mobile, tablet and desktop page width')
  await btn(coach, 'End class').click()
  await coach.getByRole('dialog').getByRole('button', { name: 'End class' }).click()
  await btn(coach, 'Start class').waitFor()
  await student.bringToFront()
  await see(student, 'Classroom unavailable')
  expect((await student.request.get(api, { headers })).status()).toBe(404)
  pass('End class revokes student access')
  await mkdir('test-results', { recursive: true })
  await writeFile(
    'test-results/live-room.json',
    JSON.stringify({ title, browsers: ['chromium', 'webkit'], passed }, null, 2),
  )
} catch (e) {
  for (const page of [coach, student])
    console.log(
      page.url(),
      (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(0, 1200),
    )
  throw e
} finally {
  await Promise.all(browsers.map((b) => b.close()))
}
