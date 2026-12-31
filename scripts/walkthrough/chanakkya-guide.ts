import { expect } from '@playwright/test'
import type { Page, Locator, Route } from 'playwright'
import { pass } from './context'
import type { GuideCheck } from './expanded-guide'

type Group = {
  number: number
  title: string
  category: string
  role: 'guest'
  checks: GuideCheck[]
}
type Probe = (page: Page) => Promise<void>
export const academyModules: Group[] = []
export const probes = new Map<string, Probe>()
function group(title: string) {
  const g: Group = {
    number: 66 + academyModules.length,
    title,
    category: 'content',
    role: 'guest',
    checks: [],
  }
  academyModules.push(g)
  return g
}
function add(g: Group, route: string, title: string, expected: string, test: Probe) {
  const id = g.number + '-' + (g.checks.length + 1)
  probes.set(id, test)
  g.checks.push({
    id,
    route,
    role: 'guest',
    title,
    action: 'At ' + route + ', ' + title + '.',
    expected,
    evidence: 'Record the browser result and any assertion mismatch.',
    run: async (run) => {
      const page = await run.visit(route, 'guest')
      const size = page.viewportSize()
      try {
        await test(page)
        return pass(expected)
      } finally {
        if (size) await page.setViewportSize(size)
      }
    },
  })
}
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const decoded = async (l: Locator) => {
  await l.scrollIntoViewIfNeeded()
  await expect(l).toBeVisible()
  await expect
    .poll(
      () =>
        l.evaluate(
          (e) =>
            e instanceof HTMLImageElement &&
            e.complete &&
            e.naturalWidth > 0 &&
            e.naturalHeight > 0,
        ),
      { timeout: 15000 },
    )
    .toBe(true)
}
const normal = (s: string) => s.replace(/\s+/g, ' ').trim()
const thumb = group('Gallery thumbnails')
const labels = group('Student captions')
const originals = group('Full-size photographs')
const sequence = group('Gallery navigation and keyboard controls')
for (const [i, { id, caption }] of expectedPhotos().entries()) {
  const n = i + 1
  const name = 'Photo ' + n + ' (asset ' + id + ')'
  const item = async (p: Page) => {
    const open = button(p, 'View all 84 photos')
    if (await open.isVisible()) await open.click()
    const target = p.locator('#achievements img[alt="Open photo ' + n + '"]')
    await expect(target).toHaveCount(1)
    return target
  }
  add(
    thumb,
    '/achievements',
    name + ' — inspect the preview',
    'Preview ' + id + '-small.webp decodes in the grid.',
    async (p) => {
      const img = await item(p)
      await expect(img).toHaveAttribute('src', '/academy/' + id + '-small.webp')
      await decoded(img)
    },
  )
  add(labels, '/achievements', name + ' — read the caption', caption, async (p) => {
    const tile = (await item(p)).locator('xpath=ancestor::button')
    await expect(tile).toBeVisible()
    expect(normal(await tile.innerText())).toBe(caption.replaceAll(' · ', ' '))
  })
  const view = async (p: Page, action: (d: Locator) => Promise<void>) => {
    const img = await item(p)
    await img.click()
    const dialog = p.getByRole('dialog', { name: 'Academy photographs' })
    try {
      await expect(dialog).toBeVisible()
      await action(dialog)
    } finally {
      if (await dialog.isVisible()) await p.keyboard.press('Escape')
    }
  }
  add(
    originals,
    '/achievements',
    name + ' — open the full photograph',
    'Viewer decodes ' + id + '.webp and displays ' + caption + '.',
    (p) =>
      view(p, async (d) => {
        const img = d.locator('img')
        await expect(img).toHaveAttribute('src', '/academy/' + id + '.webp')
        await expect(img).toHaveAttribute('alt', caption)
        await decoded(img)
      }),
  )
  const forward = i % 2 === 1
  const dest = (i + (forward ? 1 : 83)) % 84
  const method = i % 4 < 2 ? 'keyboard' : 'button'
  add(
    sequence,
    '/achievements',
    name + ' — go ' + (forward ? 'forward' : 'back') + ' by ' + method,
    'The viewer shows photo ' + (dest + 1) + ' of 84 with the matching file.',
    (p) =>
      view(p, async (d) => {
        if (method === 'keyboard') await p.keyboard.press(forward ? 'ArrowRight' : 'ArrowLeft')
        else await button(p, forward ? 'Next photo' : 'Previous photo').click()
        await expect(d.locator('img')).toHaveAttribute(
          'src',
          '/academy/' + expectedPhotos()[dest]!.id + '.webp',
        )
        await expect(d.locator('p')).toContainText(dest + 1 + ' / 84')
      }),
  )
}
for (const [width, height] of [
  [360, 800],
  [390, 844],
  [768, 1024],
  [1440, 920],
] as const) {
  const g = group('Homepage and admissions at ' + width + ' × ' + height)
  const check = (title: string, expected: string, test: Probe) =>
    add(g, '/', width + 'px — ' + title, expected, async (p) => {
      await p.setViewportSize({ width, height })
      await expect(button(p, 'Request a trial')).toBeVisible()
      await test(p)
    })
  check('check page width', 'No horizontal page overflow.', async (p) =>
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width),
  )
  check('read the main heading', 'The academy name appears in one primary heading.', async (p) => {
    await expect(p.locator('#home h1')).toHaveText('Chanakkya Chess Academy')
  })
  check('inspect the crest', 'The academy crest loads.', async (p) =>
    decoded(p.locator('header img[src*="/academy/0.webp"]:visible').first()),
  )
  check('locate the trial button', 'The button fits in the first screen.', async (p) => {
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect(button(p, 'Request a trial')).toBeInViewport({ ratio: 1 })
  })
  for (const [label, href] of [
    ['Classes & fees', '/plans'],
    ['Meet the team', '/coaches'],
    ['Courses', '/courses'],
    ['Play chess', '/play'],
    [
      'Ask about private coaching rates',
      'https://wa.me/919629223331?text=Please%20share%20one-to-one%20coaching%20rates',
    ],

    ['Arrange payment on WhatsApp', 'https://wa.me/919629223331'],
    ['Call +91 96292 23331', 'tel:+919629223331'],
    ['Instagram @chanakkya_chess_academy', 'https://www.instagram.com/chanakkya_chess_academy/'],
  ] as const) {
    check('inspect ' + label, 'Visible link points to ' + href, async (p) => {
      const link = p
        .locator('#home,#pricing,#branches')
        .getByRole('link', { name: label, exact: true })
      await expect(link).toBeVisible()
      await expect(link).toHaveAttribute('href', href)
      if (href.startsWith('#')) await expect(p.locator(href)).toHaveCount(1)
    })
  }
  for (const [name, bio, asset] of [
    ['Ananchaperumal Pavanasam', 'FIDE Master', 1],
    ['R. Vinodh', '21 years', 75],
    ['Ganesh Aranganathan', 'university chess player', 2],
    ['Praveendar Sing C.', 'Senior State Arbiter', 4],
  ] as const) {
    check(
      'inspect ' + name,
      'Coach portrait ' + asset + ' and credential “' + bio + '” appear together.',
      async (p) => {
        const card = p.locator('#coaches article').filter({ hasText: name })
        await expect(card).toContainText(bio)
        await decoded(card.locator('img[src="/academy/' + asset + '.webp"]'))
      },
    )
  }
  for (const [mode, price] of [
    ['In person', '₹700'],
    ['Online worldwide', '₹2,000–₹7,000'],
  ] as const)
    check('compare ' + mode + ' fees', price + ' per month', async (p) => {
      await expect(p.locator('#pricing h3').filter({ hasText: mode }).locator('..')).toContainText(
        price + ' per month',
      )
    })
  for (const place of [
    'Ladies Club, Block 26',
    'Ragevenda City',
    'Arch Gate',
    'Mullai School',
    'Chidambaram (Online)',
  ])
    check('find ' + place, 'One branch lists ' + place, async (p) => {
      await expect(p.locator('#branches li').filter({ hasText: place })).toBeVisible()
    })
  check(
    'check official site label and branch count',
    'Official website and four branches are shown.',
    async (p) => {
      await expect(p.locator('#home')).toContainText('Official Website')
      await expect(p.locator('#branches li')).toHaveCount(4)
      await expect(p.locator('#pricing')).not.toContainText('membership')
    },
  )
  check('count highlights', 'Eight student highlights appear.', async (p) => {
    await expect(p.locator('#achievements img[alt^="Open photo"]')).toHaveCount(8)
  })
  check('find all achievements', 'Gallery link leads to /achievements.', async (p) => {
    await expect(p.locator('#achievements a')).toHaveAttribute('href', '/achievements')
  })
  check('advance the spotlight', 'The featured student changes and playback pauses.', async (p) => {
    const image = p.locator('#home [aria-label="Student spotlight"] img:not([width])')
    const before = await image.getAttribute('src')
    await button(p, 'Next student').click()
    await expect(image).not.toHaveAttribute('src', before!)
    await expect(button(p, 'Play slideshow')).toBeVisible()
  })
  check('return to the previous student', 'The previous portrait decodes.', async (p) => {
    await button(p, 'Previous student').click()
    await decoded(p.locator('#home [aria-label="Student spotlight"] img:not([width])'))
  })
  check('scroll the achievements rail', 'The first thumbnail moves left.', async (p) => {
    const image = p.locator('#achievements img').first()
    const x = await image.evaluate((e) => e.getBoundingClientRect().x)
    await button(p, 'Scroll highlights right').click()
    await expect.poll(() => image.evaluate((e) => e.getBoundingClientRect().x)).toBeLessThan(x - 10)
  })
  const trial = (title: string, expected: string, probe: (d: Locator, p: Page) => Promise<void>) =>
    check(title, expected, async (p) => {
      if (await p.locator('#home dialog [role=status]').count())
        await p.reload({ waitUntil: 'domcontentloaded' })
      await button(p, 'Request a trial').click()
      const d = p.locator('#home dialog[open]')
      try {
        await expect(d).toBeVisible()
        await probe(d, p)
      } finally {
        await p.keyboard.press('Escape')
      }
    })
  trial('inspect the trial dialog', 'All fields fit horizontally.', async (d) =>
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true),
  )
  for (const [name, bad] of [
    ['parent', '   '],
    ['student', '  '],
    ['age', '0'],
    ['age', '100'],
    ['phone', '123'],
    ['email', 'wrong@'],
  ] as const)
    trial(
      'validate ' + name + ' with ' + JSON.stringify(bad),
      'Browser rejects the invalid ' + name + ' value.',
      async (d) => {
        const input = d.locator('[name=' + name + ']')
        await input.fill(bad)
        expect(
          await input.evaluate((e) => e instanceof HTMLInputElement && !e.validity.valid),
        ).toBe(true)
      },
    )
  trial(
    'choose in-person classes',
    'All three in-person branches are available and selection is mandatory.',
    async (d) => {
      await d.locator('[name=mode]').selectOption('In person')
      await expect(d.locator('[name=branch] option:not([disabled])')).toHaveCount(3)
      await expect(d.locator('[name=branch]')).toHaveAttribute('required', '')
    },
  )
  trial('switch to online classes', 'Branch selection disappears.', async (d) => {
    await d.locator('[name=mode]').selectOption('In person')
    await d.locator('[name=mode]').selectOption('Online')
    await expect(d.locator('[name=branch]')).toHaveCount(0)
  })
  trial('inspect the levels', 'Four experience choices are available.', async (d) => {
    await expect(d.locator('[name=level] option:not([disabled])')).toHaveText([
      'Beginner',
      'Intermediate',
      'Advanced',
      'Unsure',
    ])
  })
  for (const code of [500, 201]) {
    trial(
      'simulate a ' + code + ' response without sending an enquiry',
      code === 500
        ? 'An error appears and input is retained.'
        : 'Receipt appears with a private WhatsApp handoff and no booking promise.',
      async (d, p) => {
        let body = ''
        const intercept = async (r: Route) => {
          body = r.request().postData() ?? ''
          await r.fulfill({
            status: code,
            json: code === 201 ? { doc: { id: 'simulated' } } : { error: 'simulated' },
          })
        }
        await p.route('**/api/contact', intercept)
        try {
          for (const [key, val] of Object.entries({
            parent: 'Test Parent',
            student: 'TestChild',
            age: '9',
            phone: '+91 9000000000',
            email: 'test@example.com',
          }))
            await d.locator('[name=' + key + ']').fill(val)
          await d.locator('[name=level]').selectOption('Beginner')
          await d.locator('[name=mode]').selectOption('In person')
          await d.locator('[name=branch]').selectOption({ index: 2 })
          await button(p, 'Send trial request').click()
          if (code === 500) {
            await expect(d.getByRole('alert')).toBeVisible()
            await expect(d.locator('[name=student]')).toHaveValue('TestChild')
          } else {
            await expect(d).toContainText('not booked yet')
            const href = decodeURIComponent((await d.locator('a').getAttribute('href')) ?? '')
            expect(href).toMatch(/^https:\/\/wa.me\/919629223331\?text=/)
            expect(href).not.toMatch(/TestChild|9000000000|example.com/)
          }
          expect(JSON.parse(body).message).toContain('Vadalur')
        } finally {
          await p.unroute('**/api/contact', intercept)
        }
      },
    )
  }
  if (g.checks.length !== 41) throw Error('Unexpected responsive test count ' + g.checks.length)
}

// Snapshot of the approved gallery order and captions at e4501ea.
function expectedPhotos() {
  const albums: [number, number, string][] = [
    [5, 5, 'Advith · USA'],
    [6, 17, 'Jananisree Lokeshkumar · Under-7 state and national player'],
    [18, 28, 'Ghazal Susan Shalu · Tournament highlights'],
    [29, 33, 'Ruthvik · Belgium'],
    [34, 39, 'Our players in Canada'],
    [40, 41, 'Chess community'],
    [42, 46, 'Suren · Chennai'],
    [47, 54, 'Sivadarhani · Tournament highlights'],
    [55, 63, 'Shubana · Qatar'],
    [64, 65, 'Tournament awards · Oman'],
    [66, 66, 'Sivakarthik · Qatar'],
    [67, 67, 'Avinash · Qatar'],
    [68, 68, 'Sivakarthik · Qatar'],
    [69, 69, 'Avinash · Qatar'],
    [70, 70, 'Viswabala · Kuwait'],
    [71, 71, 'Dharun · Canada'],
    [78, 83, 'Ruthvik · Belgium'],
    [84, 84, 'Adrena · USA'],
    [1, 1, 'Ananchaperumal Pavanasam · Head coach'],
    [72, 77, 'R. Vinodh · Senior coach'],
    [2, 3, 'Ganesh Aranganathan · Trainer'],
    [4, 4, 'Praveendar Sing C. · Trainer'],
  ]
  const photos = albums.flatMap(([start, end, caption]) =>
    Array.from({ length: end - start + 1 }, (_, i) => ({ id: start + i, caption })),
  )
  const featured = [17, 71, 25, 44, 84, 36, 61, 30]
  photos.sort(
    (a, b) =>
      (featured.includes(a.id) ? featured.indexOf(a.id) : 99) -
      (featured.includes(b.id) ? featured.indexOf(b.id) : 99),
  )

  return photos
}

const launch = group('Chanakkya custom domain and admissions')
for (const [route, copy] of [
  ['/coaches', 'Senior State Arbiter'],
  ['/branches', 'Mullai School'],
  ['/plans', 'Arrange payment on WhatsApp'],
  ['/resources', 'Practice worksheets'],
  ['/events', 'Upcoming Tournaments & Events'],
  ['/faq', 'Frequently Asked Questions'],
  ['/tools', 'Complete Chess Ecosystem'],
  ['/roadmap', 'Road to Chess Mastery'],
  ['/puzzles', 'Lichess Puzzle Racer'],
  ['/register', 'Grandmaster Student'],
  ['/login', 'Password'],
]) {
  add(
    launch,
    route,
    'Check the academy page for ' + copy,
    'Visible content includes ' + copy,
    async (p) => {
      const target =
        route === '/register'
          ? p.getByPlaceholder(copy)
          : p.getByText(copy, { exact: false }).first()
      await expect(target).toBeVisible({ timeout: 15000 })
    },
  )
}
for (const route of ['/play', '/games', '/games/external', '/tournaments', '/resources']) {
  add(
    launch,
    route,
    'Check guest access to ' + route,
    'Guest sees the sign-in path without protected content',
    async (p) => {
      if (route === '/resources') await expect(p.locator('main a[href*="/login"]')).toBeVisible()
      else await expect(p).toHaveURL(/\/login\?redirect=/)
    },
  )
}
