import { getPayload } from 'payload'
import config from '@payload-config'
import { chromium, expect } from '@playwright/test'
const url = 'http://localhost:3077'
if (!process.env.DATABASE_URL?.startsWith('mongodb://127.0.0.1:27017/chess_qa_')) throw Error()
const payload = await getPayload({ config })
const password = crypto.randomUUID(),
  key = Date.now()
async function account(name: string, coach = false) {
  return payload.create({
    collection: 'users',
    context: { isSeeding: true },
    data: {
      email: key + name + '@example.com',
      name,
      password,
      roles: coach ? ['coach'] : ['user'],
    },
  })
}
const t = await account('Teacher', true),
  a = await account('Tom'),
  b = await account('Ben')
await payload.create({
  collection: 'batches',
  data: {
    name: 'Class ' + key,
    students: [a.id, b.id],
    coaches: [t.id],
    isActive: true,
    level: 'advanced',
    timing: '10 AM',
    scheduleDays: ['saturday'],
  },
})
const browser = await chromium.launch()
const page = await browser.newPage()
page.setDefaultTimeout(100000)
page.on('pageerror', (e) => console.log('Page error', e.message.slice(0, 180)))
async function login(email: string) {
  const { token } = await payload.login({ collection: 'users', data: { email, password } })
  await page.context().addCookies([{ name: 'payload-token', value: token!, url }])
}
try {
  await login(t.email)
  await page.goto(url + '/coach/students?tab=homework', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Assign homework' }).click()
  await page.getByLabel('Add batch or saved group').selectOption({ label: 'Class ' + key })
  await expect(page.locator('input[name=student]:checked')).toHaveCount(2)
  await page.getByText('Import a board image').click()
  const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
  const png = await page.evaluate(async (fen) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const c = canvas.getContext('2d')!
    const shapes = Array.from(document.querySelectorAll('details div[hidden] svg')).slice(-12)
    const pieces = fen
      .split(' ')[0]
      .replaceAll('/', '')
      .replace(/[1-8]/g, (n) => '.'.repeat(+n))
    for (let i = 0; i < 64; i++) {
      const x = (i % 8) * 64,
        y = Math.floor(i / 8) * 64
      c.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#8aae80' : '#eeeedd'
      c.fillRect(x, y, 64, 64)
      if (pieces[i] === '.') continue
      const image = new Image()
      image.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(
          new XMLSerializer().serializeToString(shapes['KQRBNPkqrbnp'.indexOf(pieces[i])]),
        )
      await image.decode()
      c.drawImage(image, x, y, 64, 64)
    }
    return canvas.toDataURL().split(',')[1]
  }, fen)
  await page
    .locator('details input[type=file]')
    .setInputFiles({
      name: 'diagram.png',
      mimeType: 'image/png',
      buffer: Buffer.from(png, 'base64'),
    })
  await expect(page.locator('[name=fen]')).toHaveValue(fen.split(' ')[0] + ' w - - 0 1', {
    timeout: 10000,
  })
  console.log('Passed screenshot recognition')
  const printed = await page.evaluate((fen) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 384
    const c = canvas.getContext('2d')!
    const pieces = fen
      .split(' ')[0]
      .replaceAll('/', '')
      .replace(/[1-8]/g, (n) => '.'.repeat(+n))
    for (let i = 0; i < 64; i++) {
      const x = (i % 8) * 48,
        y = Math.floor(i / 8) * 48
      c.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#bbb' : '#fff'
      c.fillRect(x, y, 48, 48)
      if (pieces[i] === '.') continue
      c.font = '44px "Segoe UI Symbol",serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = 'black'
      c.fillText(String.fromCodePoint(9812 + 'KQRBNPkqrbnp'.indexOf(pieces[i])), x + 24, y + 25)
    }
    return canvas.toDataURL().split(',')[1]
  }, fen)
  await page
    .locator('details input[type=file]')
    .setInputFiles({
      name: 'book.png',
      mimeType: 'image/png',
      buffer: Buffer.from(printed, 'base64'),
    })
  await page.waitForFunction(
    () => document.querySelector('canvas[width="384"]')?.getAttribute('hidden') === null,
  )
  await page.waitForTimeout(600)
  await expect(page.locator('[name=fen]')).toHaveValue(fen.split(' ')[0] + ' w - - 0 1', {
    timeout: 4000,
  })
  console.log('Passed synthetic monochrome diagram')

  await page.getByRole('button', { name: 'Suggest solution with Stockfish' }).click()
  await expect(page.locator('[name=solution]')).toHaveValue('Qxf7#', { timeout: 22000 })
  console.log('Passed local Stockfish')
  await page.locator('[name=approved]').check()
  await page.locator('input[name=title]').fill('Tactics ' + key)
  await page.locator('[name=instructions]').fill('Find mate')
  await page.locator('[name=dueDate]').fill('2030-10-01')
  await page.getByRole('button', { name: 'Assign', exact: true }).click()
  await expect(page.getByText('Tactics ' + key).first()).toBeVisible({ timeout: 45000 })
  console.log('Passed group assignment')
  await page.goto(url + '/coach/tournaments', { waitUntil: 'domcontentloaded' })
  await page.getByText('Create student tournament').click()
  await page.getByLabel('Tournament name').fill('Cup ' + key)
  await page.locator('[name=date]').fill('2030-01-01T10:00')

  for (const box of await page.locator('[name=player]').all()) await box.check()
  await page.getByRole('button', { name: 'Create tournament' }).click()
  await page.getByRole('button', { name: 'Publish round' }).click()
  await expect(page.getByText('Round 1 results')).toBeVisible({ timeout: 45000 })
  console.log('Passed event publish')
  await login(a.email)
  await page.goto(url + '/dashboard', { waitUntil: 'domcontentloaded' })
  await page
    .getByText(/Resume Game:/)
    .first()
    .waitFor()
  await page
    .getByText('Tactics ' + key)
    .first()
    .waitFor()
  console.log('Passed dashboard')
  await page.locator('[data-testid=homework-puzzle-board] [data-ready=true]').first().waitFor()
  await page.locator('[data-testid=homework-puzzle-board] [data-square=h5]').first().click()
  await page.locator('[data-testid=homework-puzzle-board] [data-square=f7]').first().click()
  await expect(page.getByText('Tried moves:', { exact: false }).first()).toBeVisible({
    timeout: 8000,
  })
  await page.getByRole('button', { name: 'Check moves' }).first().click()
  await expect(page.getByText(/Correct.*Submit your answer/).first()).toBeVisible({
    timeout: 15000,
  })
  await page.getByRole('button', { name: 'Submit answer' }).first().click()
  await expect(page.getByText(/Attempt 1: Qxf7#/).first()).toBeAttached({ timeout: 15000 })
  console.log('Passed student check and submission')
} catch (e) {
  console.error(String(e).slice(0, 650))
  console.log((await page.locator('body').innerText()).split('Homework').at(-1)?.slice(0, 640))
  process.exitCode = 1
} finally {
  await browser.close()
  await payload.destroy()
}
