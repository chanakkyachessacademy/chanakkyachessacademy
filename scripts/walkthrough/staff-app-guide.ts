import { expect } from '@playwright/test'
import type { GuideCheck } from './expanded-guide'
import { base, pass, verify, type Role } from './context'

const checks: GuideCheck[] = []
const portals = [
  { role: 'coach', route: '/coach', title: 'Coach Panel', work: 'Schedule', workRoute: '/coach/schedule' },
  { role: 'admin', route: '/admin', title: 'Admin Dashboard', work: 'Batches and Enrollment', workRoute: '/admin/collections/batches' },
] as const

function add(role: Role, route: string, title: string, action: string, expected: string, run: GuideCheck['run']) {
  checks.push({ id: `63-${checks.length + 1}`, role, route, title, action, expected, evidence: 'Capture the browser result and resulting URL or manifest values.', run })
}

for (const { role, route, title, work, workRoute } of portals) {
  add(role, route, `${title} installs with its own launch destination`,
    'Open the staff home in Chromium and inspect its linked app manifest and icon files.',
    `The manifest uses ${route} as its identity, launch URL and scope, with standalone display and two valid PNG icons.`,
    async run => {
      const page = await run.visit(route, role)
      const link = page.locator('head link[rel="manifest"]')
      await expect(link).toHaveCount(1)
      await expect(link).toHaveAttribute('href', `${route}.webmanifest`)
      await expect(page.locator('head meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', title)
      await expect(page.locator('head link[rel="apple-touch-icon"]')).toHaveCount(1)
      const devtools = await page.context().newCDPSession(page)
      try {
        await expect.poll(async () => (await devtools.send('Page.getInstallabilityErrors')).installabilityErrors)
          .toEqual([])
      } finally {
        await devtools.detach()
      }
      const response = await page.request.get(new URL(`${route}.webmanifest`, base).href)
      verify(response.ok() && response.headers()['content-type']?.includes('application/manifest+json'), 'Invalid manifest response.')
      const manifest = await response.json()
      expect(manifest).toMatchObject({ id: route, start_url: route, scope: route, display: 'standalone', short_name: title })
      for (const size of [192, 512]) {
        const icon = manifest.icons.find((item: { sizes: string }) => item.sizes === `${size}x${size}`)
        verify(icon?.type === 'image/png', `No ${size}px PNG icon was listed.`)
        const dimensions = await page.evaluate(async (src: string) => {
          const img = new Image()
          img.src = src
          await img.decode()
          return [img.naturalWidth, img.naturalHeight]
        }, icon.src)
        expect(dimensions).toEqual([size, size])
      }
      return pass(`${route} has a standalone manifest and Chromium decoded the 192px and 512px icons.`)
    })

  for (const width of [390, 1440]) {
    add(role, route, `${title} has keyboard-accessible installation at ${width}px`,
      `At ${width}px, use the keyboard to open the installation help and dismiss it with Escape.`,
      'The named install control fits the screen, and the dialog traps focus and restores it to the control when dismissed.',
      async run => {
        const page = await run.page(role)
        const context = await page.context().browser()!.newContext({
          storageState: await page.context().storageState(), viewport: { width, height: 900 },
        })
        try {
          await context.addInitScript(() => window.addEventListener('beforeinstallprompt', event => event.stopImmediatePropagation(), true))
          const target = await context.newPage()
          await target.goto(new URL(route, base).href)
          const install = target.getByRole('button', { name: 'Install app', exact: true })
          await expect(install).toBeVisible()
          await install.focus()
          await target.keyboard.press('Enter')
          const dialog = target.getByRole('dialog', { name: `Install ${title}` })
          await expect(dialog).toBeVisible()
          await target.keyboard.press('Tab')
          await expect(dialog).toContainText('Add to Home Screen')
          await expect(dialog).toContainText('Open as Web App')
          verify(await dialog.evaluate(el => el.contains(document.activeElement)), 'Tab left the installation dialog.')
          verify(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Page overflows the viewport.')
          await target.keyboard.press('Escape')
          await expect(dialog).toBeHidden()
          await expect(install).toBeFocused()
          return pass(`The ${width}px layout showed installation help, kept focus in the dialog, and restored focus on Escape.`)
        } finally {
          await context.close()
        }
      })
  }

  add(role, route, `${title} opens the staff member’s next task`,
    `Launch ${route} with the correct account and open ${work}.`,
    `The management task opens at ${workRoute}.`,
    async run => {
      const page = await run.visit(route, role)
      await page.getByRole('link', { name: work, exact: true }).filter({ visible: true }).first().click()
      await expect(page).toHaveURL(url => url.pathname === workRoute, { timeout: 20000 })
      return pass(`The ${role} opened ${workRoute} from the app start page.`)
    })

  for (const other of ['guest', 'student'] as const) {
    const expected = other === 'student' ? '/dashboard' : role === 'admin' ? '/admin/login' : '/coach/sign-in'
    add(other, route, `${title} enforces access when launched by a ${other}`,
      `Open ${route} as a ${other}.`,
      `The browser opens ${expected} and keeps the staff dashboard and its install control private.`,
      async run => {
        const page = await run.visit(route, other)
        await expect(page).toHaveURL(url => url.pathname === expected, { timeout: 20000 })
        if (other === 'student') {
          await expect(page.locator('head link[rel="manifest"]')).toHaveAttribute('href', '/dashboard.webmanifest')
          await expect(page.getByRole('button', { name: 'Install app', exact: true })).toHaveCount(1)
        } else {
          await expect(page.getByRole('button', { name: 'Install app', exact: true })).toHaveCount(0)
        }
        return pass(`${route} redirected to ${expected} and kept the staff app control private.`)
      })
  }
}

add('guest', '/', 'Public browsing retains the public app identity',
  'Open the academy homepage and inspect its linked web app manifest.',
  'The manifest starts at the public homepage and does not use either staff identity.',
  async run => {
    const page = await run.visit('/')
    const link = page.locator('head link[rel="manifest"]')
    await expect(link).toHaveCount(1)
    await expect(link).toHaveAttribute('href', '/manifest.webmanifest')
    const response = await page.request.get(new URL('/manifest.webmanifest', page.url()).href)
    verify(response.ok(), 'The public manifest could not be loaded.')
    const manifest = await response.json()
    expect(manifest.start_url).toBe('/')
    verify(manifest.id !== '/admin' && manifest.id !== '/coach', 'The public app reused a staff identity.')
    return pass('The public homepage linked its own manifest with / as its start URL.')
  })

export const staffAppModule = { number: 63, title: 'Install and launch the academy management apps', category: 'admin', role: 'admin' as const, checks }
