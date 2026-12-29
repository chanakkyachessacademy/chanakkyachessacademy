import { chromium, webkit, expect, type Page } from '@playwright/test'
import { localTestPersonas } from '../../src/lib/qa-personas'
const baseURL = 'http://localhost:3138'
if (!/^mongodb:\/\/127\.0\.0\.1:\d+\/chess_qa_open\d+$/.test(process.env.DATABASE_URL || ''))
  throw Error('Use isolated local openings database')
const chrome = await chromium.launch()
const safari = await webkit.launch()
const coach = await chrome.newPage({ baseURL, viewport: { width: 1440, height: 1000 } })
const student = await safari.newPage({ baseURL, viewport: { width: 390, height: 844 } })
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first()
const click = async (p: Page, name: string) => button(p, name).click()
const see = async (p: Page, text: string) => p.getByText(text, { exact: true }).first().waitFor()
const errors: string[] = []
async function signIn(p: Page, role: 'student' | 'coach') {
  const u = localTestPersonas.find((x) => x.role === role)!
  p.setDefaultTimeout(150000)
  p.on('pageerror', (e) => {
    console.log('browser error', e.message.slice(0, 140))
    errors.push(e.message)
  })
  p.on('response', (r) => {
    if (r.status() >= 500) console.log('HTTP', r.status(), r.url().slice(0, 90))
  })
  await p.routeWebSocket('**/_next/webpack-hmr*', () => {})
  const url = u.route + '/openings'
  if (process.env.QA_CLASSROOM_API_LOGIN === '1') {
    const res = await p.request.post('/api/users/login', {
      headers: { Origin: baseURL },
      data: { email: u.email, password: u.password },
    })
    expect(res.ok()).toBe(true)
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    await see(p, 'Ready to teach')
    console.log(role, 'signed in using browser session')
    return
  }
  await p.goto('/login?redirect=' + url, { waitUntil: 'domcontentloaded', timeout: 150000 })
  await p.locator('input[type=email]').fill(u.email)
  await p.locator('input[type=password]').fill(u.password)
  await click(p, 'Sign In to Account')
  await p.waitForURL('**' + url, { timeout: 150000, waitUntil: 'commit' })
  await see(p, 'Ready to teach')
  console.log(role, 'signed in', p.url())
}
try {
  await signIn(coach, 'coach')
  await signIn(student, 'student')
  await click(coach, 'Explorer')
  await coach.getByLabel('Search openings').fill('B90')
  await coach.locator('.oa-result').first().click()
  await click(coach, 'Next →')
  await click(coach, 'Teach live')
  await coach.getByText(/Prepared\. In your classroom/).waitFor()
  await click(coach, 'Save on device')
  await see(coach, 'Saved on this device.')
  await click(coach, 'My library')
  await coach
    .getByText(/Favourite · Sicilian/)
    .first()
    .waitFor()
  console.log('catalogue, live handoff and IndexedDB saved')
  await click(coach, 'Courses')
  await click(coach, 'Open course')
  await coach.getByText('Edit study', { exact: true }).click()
  const title = 'QA openings ' + Date.now()
  await coach.getByLabel('Study title').fill(title)
  await coach.getByLabel('Private coach notes').fill('PRIVATE TEST NOTE')
  await coach.getByLabel('Assign to').selectOption({ label: 'Aarav Mehta' })
  await click(coach, 'Assign study')
  await see(coach, 'Assigned to 1 student(s).')
  console.log('coach assigned', title)
  await click(student, 'Assignments')
  await click(student, 'Refresh')
  await student.getByText(title, { exact: false }).first().click()
  await student
    .getByRole('button', { name: /1. Fight for the centre/ })
    .first()
    .click()
  expect(await student.getByText('PRIVATE TEST NOTE').count()).toBe(0)
  expect(await student.getByText('Assign study').count()).toBe(0)
  await click(student, 'Practise')
  await click(student, 'Start training')
  for (const san of ['d4', 'e4', 'Nf3', 'Bc4', 'O-O']) {
    await student.getByLabel('Your move').fill(san)
    await click(student, 'Play move')
    if (san === 'd4') {
      await see(student, 'Outside this line. Try again.')
      await click(student, 'Show hint')
    }
  }
  await see(student, 'Progress saved')
  console.log('student completed line and synced')
  await click(student, 'Progress')
  await student.getByText(title, { exact: false }).first().click()
  await student
    .getByText(/Fight for the centre · Practice/)
    .first()
    .waitFor()
  expect(
    await student.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  ).toBeTruthy()
  await click(coach, 'Progress')
  await click(coach, 'Refresh')
  await coach
    .getByText(new RegExp(title + ' · 1/6'))
    .first()
    .click()
  await coach
    .getByText(/Fight for the centre · Practice/)
    .first()
    .waitFor()
  console.log('coach saw progress')
  await click(student, 'Courses')
  await click(student, 'Open course')
  for (const mode of ['Test', 'Random', 'Review', 'Speed', 'Engine']) {
    await click(student, 'Practise')
    await student.getByLabel('Training mode').selectOption(mode)
    await click(student, 'Start training')
    if (mode === 'Test') expect(await button(student, 'Show hint').count()).toBe(0)
    if (mode === 'Speed') {
      await student.getByText(/Time is up/).waitFor({ timeout: 30000 })
    } else {
      for (const move of mode === 'Engine' ? ['e4'] : ['e4', 'Nf3', 'Bc4', 'O-O']) {
        await student.getByLabel('Your move').fill(move)
        await click(student, 'Play move')
      }
      await see(student, mode === 'Engine' ? 'Your turn' : 'Progress saved')
    }
    await click(student, '← Back to study')
    console.log(mode, 'passed')
  }
  if (process.env.QA_OPENING_GAMES === '1') {
    await click(coach, 'Game review')
    await coach.getByLabel('Review student').selectOption({ label: 'Aarav Mehta' })
    await click(coach, 'Analyse synced games')
    await coach
      .getByText(/Played Bc4 × 2/)
      .first()
      .waitFor()
    await click(coach, 'Create homework')
    await click(coach, 'Assign study')
    await see(coach, 'Assigned to 1 student(s).')
    console.log('two archived games matched and review assigned')
  }
  await coach.goto('/coach/classrooms/new', { waitUntil: 'domcontentloaded', timeout: 150000 })
  await coach.getByLabel('Classroom title').fill(title)
  await coach.locator('#classroom-batch').selectOption({ label: 'Walkthrough practice cohort' })
  await expect(coach.getByText('Board only')).toHaveCount(0)
  await expect(coach.getByLabel('Meeting link')).toHaveAttribute('required','')
  await coach.getByLabel('Meeting link').fill('https://meet.google.com/abc-defg-hij')
  await click(coach, 'Start now')
  await see(coach, 'Teaching board')
  const room = coach.url().split('/').pop()
  await student.goto('/dashboard/classrooms/' + room, {
    waitUntil: 'domcontentloaded',
    timeout: 150000,
  })
  await see(student, 'Attendance recorded')
  for (const page of [coach,student]) {
    await expect(page.getByRole('link',{name:'Join Google Meet'})).toHaveAttribute('href','https://meet.google.com/abc-defg-hij')
  }
  await coach.locator('summary').filter({ hasText: 'Opening academy' }).click()
  await coach.getByLabel('Course chapter').selectOption({ label: 'Italian crossroads' })
  await click(coach, 'Load prepared chapter')
  await click(coach, 'Share board')
  await expect(student.getByTestId('chessboard').first()).toHaveAttribute(
    'data-position',
    /4P3.* b KQkq/,
    { timeout: 40000 },
  )
  const opening = coach
    .locator('details')
    .filter({ has: coach.locator('summary').filter({ hasText: 'Opening academy' }) })
    .last()
  const board = student.getByTestId('chessboard').first()
  await opening.getByRole('button', { name: 'c5', exact: true }).click()
  await expect(board).toHaveAttribute('data-position', /2p5.*4P3.* w KQkq/, { timeout: 40000 })
  await opening.getByRole('button', { name: '← Back' }).click()
  await expect(board).toHaveAttribute('data-position', /4P3.* b KQkq/, { timeout: 40000 })
  await click(coach, 'Pause sync · Private preview')
  await opening.getByRole('button', { name: 'c5', exact: true }).click()
  await expect(coach.getByRole('button', { name: 'Share with class' })).toBeEnabled()
  await expect(board).toHaveAttribute('data-position', /4P3.* b KQkq/)
  console.log('Opening forward, back and private preview passed')
  await coach.locator('summary').filter({ hasText: 'Puzzle library' }).click()
  await coach
    .getByRole('button', { name: /Mate in one · 1 White/ })
    .first()
    .click()
  await expect(student.getByTestId('chessboard').first()).toHaveAttribute(
    'data-position',
    /4P3.* b KQkq/,
  )
  await click(coach, 'Share with class')
  await expect(student.getByTestId('chessboard').first()).toHaveAttribute(
    'data-position',
    /^N7\/8\/8\/8\/4B3/,
    { timeout: 40000 },
  )
  await expect(student.locator('summary').filter({ hasText: 'Puzzle library' })).toHaveCount(0)
  console.log('Private puzzle preview and student sharing passed')
  await expect(coach.getByLabel('Best move', { exact: true })).toHaveValue('Rd1#')
  await click(coach, 'End class')
  await coach.getByRole('dialog').getByRole('button', { name: 'End class' }).click()
  console.log('prepared B90 first move reached student board')
  expect(errors).toEqual([])
} catch (err) {
  for (const p of [coach, student])
    console.log(
      p.url(),
      (
        await p
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(-700),
    )
  throw err
} finally {
  await chrome.close()
  await safari.close()
}
