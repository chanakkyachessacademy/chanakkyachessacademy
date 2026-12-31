import { expect, test } from '@playwright/test'

const site = process.env.PROD_URL || 'http://localhost:3000'
const origin = process.env.NEXT_PUBLIC_SERVER_URL || site

for (const width of [390, 768, 1440]) {
  test('public homepage and trial dialog at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const response = await page.goto(site)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Chanakkya')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new URL(origin).origin)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    const trial = page.getByRole('button', { name: /request a trial/i }).first()
    await trial.focus()
    await trial.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  })
}

test('public page metadata and protected routes', async ({ page, request }) => {
  for (const path of ['/coaches', '/achievements', '/plans', '/branches', '/contact']) {
    const response = await page.goto(site + path)
    expect(response?.status()).toBe(200)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new URL(path, origin).href)
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', new URL(path, origin).href)
    expect((await page.title()).match(/Chanakkya Chess Academy/g)).toHaveLength(1)
  }
  const login = await request.get(site + '/admin/login')
  expect(login.headers()['x-robots-tag']).toContain('noindex')
})
