import { chromium, expect } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { academySamples } from './academy-fixtures'
import { localTestPersonas } from '../../src/lib/qa-personas'
const baseURL = 'http://localhost:3138'
const { title } = JSON.parse(await readFile('test-results/live-room.json', 'utf8'))
if (!/^QA Live \d+$/.test(title)) throw Error('Run live-room-check first.')
const browser = await chromium.launch()
try {
  for (const [index, account] of [
    academySamples.guardian,
    localTestPersonas.find((p) => p.role === 'free')!,
  ].entries()) {
    const context = await browser.newContext({ baseURL })
    const page = await context.newPage()
    const response = await context.request.post('/api/users/login', {
      headers: { Origin: baseURL },
      data: { email: account.email, password: account.password },
    })
    expect(response.status()).toBe(200)
    if (index === 0) {
      await page.goto('/dashboard/guardian', { timeout: 150000 })
      await page.locator('summary').filter({ hasText: title }).click({ timeout: 20000 })
      await expect(
        page.getByText('Review your Sicilian defence', { exact: true }).first(),
      ).toBeVisible()
      await expect(page.getByText('Coach private test')).toHaveCount(0)
      await expect(
        page.getByText('4 attempts · 3 correct · 4 questions', { exact: true }).first(),
      ).toBeVisible()
      console.log('Linked guardian recap and marks')
    } else {
      const res = await page.goto('/dashboard/classrooms', { timeout: 90000 })
      expect(res?.ok()).toBeTruthy()
      expect(page.url()).toContain('/dashboard/classrooms')
      await expect(
        page.getByRole('heading', { name: 'Live classrooms', exact: true }).first(),
      ).toBeVisible()
      await expect(page.getByText(title, { exact: false })).toHaveCount(0)
      console.log('Unrelated student cannot see report')
    }
    await context.close()
  }
  await writeFile(
    'test-results/classroom-recaps.json',
    JSON.stringify({ title, guardian: true, unrelatedStudentExcluded: true }),
  )
} finally {
  await browser.close()
}
