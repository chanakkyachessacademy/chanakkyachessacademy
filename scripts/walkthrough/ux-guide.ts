import { expect } from '@playwright/test'
import type { Locator, Page, Route } from 'playwright'
import { base, blocked, pass, verify, type Role, type Run } from './context'
import type { GuideCheck } from './expanded-guide'

type Target = (page: Page) => Locator
type Interaction = {
  action: string
  expected: string
  run: (page: Page, target: Locator) => Promise<void>
}
type Surface = {
  route: string
  area: string
  control: string
  target: Target
  interaction: Interaction
  role?: Role
  demo?: boolean
}
type Measurement = {
  label: string
  action: string
  expected: string
  evidence: string
  width: number
  run: (page: Page, target: Locator) => Promise<string>
}

const firstVisible = (locator: Locator) => locator.filter({ visible: true }).first()
const byRole = (role: Parameters<Page['getByRole']>[0], name: string | RegExp): Target =>
  page => firstVisible(page.getByRole(role, { name }))
const button = (name: string | RegExp) => byRole('button', name)
const link = (name: string | RegExp) => byRole('link', name)
const heading = (name: string | RegExp) => byRole('heading', name)
const label = (name: string | RegExp): Target => page => firstVisible(page.getByLabel(name))
const selector = (css: string): Target => page => firstVisible(page.locator(css))

async function ready(run: Run, surface: Surface, role: Role, width: number) {
  const page = await run.page(role)
  await page.setViewportSize({ width, height: width === 390 ? 560 : 900 })
  const url = new URL(surface.route, base)
  if (page.url() !== url.href) await run.visit(surface.route, role)
  const target = surface.target(page)
  await expect(target).toBeVisible({ timeout: 12000 })
  return { page, target }
}

async function centered(target: Locator) {
  // Let portal transitions and late layout changes settle before measuring the hit.
  await expect.poll(async () => {
    await target.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }))
    return (await hit(target)).ok
  }, { timeout: 5000 }).toBe(true)
}

async function hit(target: Locator) {
  return target.evaluate(element => {
    const rect = element.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const top = document.elementFromPoint(x, y)
    return {
      ok: top === element || element.contains(top),
      x: Math.round(x), y: Math.round(y),
      top: top?.tagName.toLowerCase() ?? 'outside viewport',
    }
  })
}

async function focusPaint(target: Locator) {
  return target.evaluate(element => {
    const styles = getComputedStyle(element)
    const outline = styles.outlineStyle !== 'none' && Number.parseFloat(styles.outlineWidth) > 0
      ? styles.outline : 'none'
    return {
      outline,
      shadow: styles.boxShadow,
      border: styles.borderColor,
      background: styles.backgroundColor,
      focused: element.matches(':focus-visible'),
    }
  })
}

const measurements: Measurement[] = [
  {
    label: 'exposes a descriptive name in the accessibility tree',
    action: 'Inspect the control in Chromium’s accessibility tree.',
    expected: 'The control has an interactive role and a descriptive accessible name.',
    evidence: 'Record the role and accessible name as shown by Chromium.',
    width: 1280,
    run: async (_page, target) => {
      const entry = (await target.ariaSnapshot()).split('\n')[0]
      verify(/^- (?:button|link|textbox|searchbox|combobox|checkbox|switch|tab|spinbutton) ".+?"/.test(entry),
        `Expected a named interactive role. Chromium reported ${entry || 'no accessible entry'}.`)
      return entry
    },
  },
  {
    label: 'has a 24px touch target on a phone',
    action: 'Open the page at 390px and measure the rendered control.',
    expected: 'The rendered hit area is at least 24 by 24 CSS pixels.',
    evidence: 'Record the control width and height in CSS pixels.',
    width: 390,
    run: async (_page, target) => {
      const size = await target.boundingBox()
      verify(size && size.width >= 23.9 && size.height >= 23.9,
        `Touch area is ${size ? `${size.width.toFixed(1)} × ${size.height.toFixed(1)}px` : 'unavailable'}.`)
      return `Touch area ${size.width.toFixed(1)} × ${size.height.toFixed(1)} CSS pixels.`
    },
  },
  {
    label: 'stays reachable past fixed bars on a short phone',
    action: 'At 390 × 560px, scroll to the control and test the element at its center.',
    expected: 'The control receives the hit at its center.',
    evidence: 'Record the screen coordinates and element that receives the hit.',
    width: 390,
    run: async (_page, target) => {
      await centered(target)
      const result = await hit(target)
      verify(result.ok, `Control center (${result.x}, ${result.y}) is covered by ${result.top}.`)
      return `Hit at (${result.x}, ${result.y}) reached the control via ${result.top}.`
    },
  },
  {
    label: 'shows a visible focus treatment for keyboard users',
    action: 'Use keyboard focus and compare the control’s displayed styles before and after focus.',
    expected: 'Keyboard focus produces a visible outline, ring, border, or background change.',
    evidence: 'Record which displayed focus treatment changed.',
    width: 1280,
    run: async (page, target) => {
      await page.bringToFront()
      await expect(target).toBeEnabled({ timeout: 10000 })
      await target.evaluate(element => (element as HTMLElement).blur())
      const before = await focusPaint(target)
      await page.keyboard.press('Tab')
      await target.focus()
      await expect(target).toBeFocused({ timeout: 10000 })
      let after = await focusPaint(target)
      const paints = ['outline', 'shadow', 'border', 'background'] as const
      await expect.poll(async () => {
        after = await focusPaint(target)
        return after.focused && paints.some(property => before[property] !== after[property])
      }, { timeout: 1500, message: 'Keyboard focus treatment' }).toBe(true).catch(() => {})
      const changes = paints.filter(property => before[property] !== after[property])
      verify(after.focused && changes.length, 'The focused control has no distinct visible keyboard focus treatment.')
      return `The browser marked the control focus-visible. Changed: ${changes.join(', ')}.`
    },
  },
  {
    label: 'remains operable with larger text on a phone',
    action: 'At 390px, increase the document’s root text size to 125%, then scroll to the control.',
    expected: 'The control fits within the viewport and its center can still be reached.',
    evidence: 'Record the larger-text setting and horizontal control bounds.',
    width: 390,
    run: async (page, target) => {
      const original = await page.locator('html').evaluate(element => {
        const previous = element.style.fontSize
        element.style.fontSize = '125%'
        return previous
      })
      try {
        await centered(target)
        const rect = await target.boundingBox()
        const result = await hit(target)
        verify(rect && rect.x >= -1 && rect.x + rect.width <= 391 && result.ok,
          `At 125% root text, the control bounds were ${rect ? `${Math.round(rect.x)}–${Math.round(rect.x + rect.width)}px` : 'unavailable'}; hit on ${result.top}.`)
        return `125% root text. Control spans ${Math.round(rect.x)}–${Math.round(rect.x + rect.width)}px and receives the center hit.`
      } finally {
        await page.locator('html').evaluate((element, previous) => { element.style.fontSize = previous }, original)
      }
    },
  },
]

function group(number: number, title: string, category: string, role: Role, surfaces: Surface[]) {
  const checks: GuideCheck[] = []
  for (const surface of surfaces) {
    const activeRole = surface.role ?? role
    const add = (title: string, action: string, expected: string, evidence: string, width: number, observe: Measurement['run']) => {
      checks.push({
        id: `${number}-${checks.length + 1}`, title, action, expected, evidence, role: activeRole, route: surface.route,
        run: async run => {
          if (surface.demo && !run.fixtures.has('CLIENT_DEMO')) return blocked('This UX check uses the seeded client demo.')
          const { page, target } = await ready(run, surface, activeRole, width)
          return pass(await observe(page, target))
        },
      })
    }
    for (const check of measurements) {
      add(`${surface.area}: ${surface.control} ${check.label}`, `On ${surface.area}, locate ${surface.control}. ${check.action}`,
        check.expected, check.evidence, check.width, check.run)
    }
    const interaction = surface.interaction
    add(`${surface.area}: ${surface.control} gives the expected response`, interaction.action, interaction.expected,
      'Record the resulting URL, visible UI state, or field value.', 1280, async (page, target) => {
        await interaction.run(page, target)
        return interaction.expected
      })
  }
  return { number, title, category, role, checks }
}

function navigate(control: string, destination: RegExp): Interaction {
  return {
    action: `Activate ${control} on the current page.`,
    expected: `Chromium opens the local destination matching ${destination.source}.`,
    run: async (page, target) => {
      await target.click()
      await expect(page).toHaveURL(url => url.origin === base && destination.test(url.pathname), { timeout: 20000 })
    },
  }
}

function reveal(control: string, outcome: string, result: Target): Interaction {
  return {
    action: `Activate ${control} and inspect the resulting page state.`,
    expected: outcome,
    run: async (page, target) => {
      await target.click()
      await expect(result(page)).toBeVisible({ timeout: 12000 })
      if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape')
    },
  }
}

function enterText(control: string, sample: string): Interaction {
  return {
    action: `Enter “${sample}” in ${control} and press Tab.`,
    expected: `${control} retains “${sample}” after leaving the field.`,
    run: async (_page, target) => {
      const original = await target.inputValue()
      try {
        await target.fill(sample)
        await target.press('Tab')
        await expect(target).toHaveValue(sample)
      } finally {
        await target.fill(original)
      }
    },
  }
}

function choice(control: string, option: string | number): Interaction {
  return {
    action: `Choose ${typeof option === 'string' ? option : 'the first available option'} in ${control}.`,
    expected: `${control} reflects the selected option.`,
    run: async (_page, target) => {
      const selected = await target.selectOption(typeof option === 'string' ? { label: option } : { index: option })
      verify(selected[0], 'No selectable option was reached.')
      await expect(target).toHaveValue(selected[0])
    },
  }
}

const publicUX = group(51, 'Public discovery and enrollment UX', 'content', 'guest', [
  { route: '/', area: 'Academy home', control: 'Explore Courses', target: link('Explore Courses'), interaction: navigate('Explore Courses', /^\/courses$/) },
  { route: '/contact', area: 'Admissions inquiry', control: 'detailed message', target: label('Detailed Message'), interaction: enterText('Detailed message', 'Can my child try the weekend class?') },
  { route: '/courses', area: 'Course library', control: 'Free Chess Orientation', target: link(/Free Chess Orientation/i), interaction: navigate('Free Chess Orientation', /^\/courses\/[^/]+$/), demo: true },
  { route: '/video-classes', area: 'Video catalog', control: 'lesson search', target: byRole('textbox', /search|what would/i), interaction: enterText('Lesson search', 'Endgame') },
  { route: '/plans', area: 'Pricing', control: 'Yearly Billing', target: button('Yearly Billing'), interaction: reveal('Yearly Billing', 'The annual payment qualifier appears in the pricing cards.', page => firstVisible(page.getByText('Billed annually', { exact: false }))) },
  { route: '/tournaments', area: 'Tournament hub', control: 'Riverside Junior Rapid', target: link(/Riverside Junior Rapid/i), interaction: navigate('Riverside Junior Rapid', /^\/tournaments\/[^/]+$/), demo: true },
  { route: '/games', area: 'Game explorer', control: 'Review Chess.com or Lichess games', target: link('Review Chess.com or Lichess games'), interaction: navigate('Review Chess.com or Lichess games', /^\/games\/external$/) },
])

const studentUX = group(52, 'Student and guardian daily task UX', 'academy', 'student', [
  { route: '/dashboard', area: 'Student home', control: 'Book 1-on-1 Class', target: link('Book 1-on-1 Class'), interaction: navigate('Book 1-on-1 Class', /^\/dashboard\/book-session$/) },
  { route: '/dashboard/attendance', area: 'Attendance calendar', control: 'Request leave', target: button('Request leave'), interaction: reveal('Request leave', 'The request leave dialog opens with a labeled reason field.', label('Reason for absence')), demo: true },
  { route: '/dashboard/classrooms', area: 'Classroom list', control: 'Upcoming & Live', target: button('Upcoming & Live'), interaction: {
    action: 'Activate Past Sessions, then select Upcoming & Live again.',
    expected: 'The Upcoming & Live filter reports its selected state.',
    run: async (page, target) => {
      await button('Past Sessions')(page).click()
      await target.click()
      await expect(target).toHaveAttribute('aria-pressed', 'true')
    },
  }, demo: true },
  { route: '/dashboard/quizzes', area: 'Academy quiz list', control: 'Forks and double attacks quiz', target: link(/Forks and double attacks quiz/i), interaction: navigate('Forks and double attacks quiz', /^\/dashboard\/quizzes\/[^/]+$/), demo: true },
  { route: '/dashboard/book-session', area: 'Private class booking', control: 'Your Head Coach', target: button('Your Head Coach'), interaction: {
    action: 'Choose a different coach, then choose Your Head Coach for the private class.',
    expected: 'The previous coach is deselected and Your Head Coach reports that it is selected.',
    run: async (_page, target) => {
      const other = firstVisible(target.locator('..').getByRole('button', { name: /^(?!Your Head Coach$).+/ }))
      await other.click()
      await expect(target).toHaveAttribute('aria-pressed', 'false')
      await target.click()
      await expect(target).toHaveAttribute('aria-pressed', 'true')
    },
  }, demo: true },
  { route: '/dashboard/fees', area: 'Student fee history', control: 'Pay fee', target: button('Pay fee'), interaction: {
    action: 'Simulate an unavailable checkout response, activate Pay fee, and inspect the message near the button.',
    expected: 'The simulated checkout failure is announced as status feedback and Pay fee is available again.',
    run: async (page, target) => {
      const endpoint = '**/api/academy/checkout'
      const error = 'Demo checkout is unavailable. Please try again shortly.'
      const simulated = (route: Route) => route.fulfill({ status: 503, json: { error } })
      await page.route(endpoint, simulated)
      try {
        await target.click()
        await expect(page.getByRole('status').filter({ hasText: error })).toBeVisible()
        await expect(target).toBeEnabled()
      } finally {
        await page.unroute(endpoint, simulated)
      }
    },
  }, demo: true },
  { route: '/dashboard/guardian', area: 'Linked guardian reports', control: 'Ananya Rao', target: button('Ananya Rao'), interaction: reveal('Ananya Rao', 'The guardian report displays Ananya Rao’s heading.', heading('Ananya Rao')), role: 'guardian', demo: true },
])

const coachUX = group(53, 'Coach operations UX', 'coaching', 'coach', [
  { route: '/coach', area: 'Coach home', control: 'Mark Attendance', target: link('Mark Attendance'), interaction: navigate('Mark Attendance', /^\/coach\/attendance$/) },
  { route: '/coach/students', area: 'Student roster', control: 'roster search', target: byRole('textbox', /search/i), interaction: enterText('Roster search', 'Meera') },
  { route: '/coach/attendance', area: 'Attendance sheet', control: 'session topic', target: label('Session Topic'), interaction: enterText('Session topic', 'Rook endgame practice') },
  { route: '/coach/classrooms', area: 'Coach classroom list', control: 'Past Sessions', target: button('Past Sessions'), interaction: {
    action: 'Select Past Sessions in the classroom list.',
    expected: 'Past Sessions reports that it is selected.',
    run: async (_page, target) => {
      await target.click()
      await expect(target).toHaveAttribute('aria-pressed', 'true')
    },
  }, demo: true },
  { route: '/coach/reviews', area: 'Game review queue', control: 'Open Review', target: link('Open Review'), interaction: navigate('Open Review', /^\/coach\/reviews\/[^/]+$/), demo: true },
  { route: '/coach/schedule', area: 'Weekly timetable', control: 'Live classrooms', target: link('Live classrooms'), interaction: navigate('Live classrooms', /^\/coach\/classrooms$/) },
  { route: '/coach/exhibitions', area: 'Exhibition setup', control: 'Exhibition name', target: label('Exhibition name'), interaction: enterText('Exhibition name', 'Weekend junior showcase') },
])

const adminUX = group(54, 'Admin configuration and record UX', 'admin', 'admin', [
  { route: '/admin', area: 'Admin landing', control: 'Private Bookings', target: link('Private Bookings'), interaction: navigate('Private Bookings', /^\/admin\/collections\/one-on-one-sessions$/) },
  { route: '/admin/collections/users', area: 'Admin user directory', control: 'Search by Name', target: label('Search by Name'), interaction: enterText('Search by Name', 'Isha') },
  { route: '/admin/collections/users/create', area: 'New user editor', control: 'Name', target: selector('#field-name'), interaction: enterText('Name', 'Sample learner') },
  { route: '/admin/collections/academy-fees/create', area: 'New fee editor', control: 'Title', target: selector('#field-title'), interaction: enterText('Title', 'Winter coaching preview') },
  { route: '/admin/globals/ai-settings', area: 'Academy AI settings', control: 'Model Identifier', target: selector('#field-model'), interaction: enterText('Model Identifier', 'ux-preview-model') },
  { route: '/admin/whatsapp-fee-reminders', area: 'WhatsApp fee reminders', control: 'Template language code', target: label('Template language code'), interaction: enterText('Template language code', 'en_GB') },
  { route: '/admin/globals/payment-settings', area: 'Payment configuration', control: 'Gateways & Currency', target: button('Gateways & Currency'), interaction: reveal('Gateways & Currency', 'The Razorpay gateway setting is displayed.', page => firstVisible(page.getByText(/Enable Razorpay/i))) },
])

const sharedUX = group(55, 'Sign-in, reference and chess tool UX', 'auth', 'guest', [
  { route: '/login', area: 'Sign-in', control: 'Email Address', target: label('Email Address'), interaction: enterText('Email Address', 'learner@example.test') },
  { route: '/register', area: 'Registration', control: 'Full Name', target: label('Full Name'), interaction: enterText('Full Name', 'Sample learner') },
  { route: '/privacy', area: 'Privacy policy', control: 'Back to Home', target: link('Back to Home'), interaction: navigate('Back to Home', /^\/$/) },
  { route: '/posts', area: 'Article archive', control: 'Search Archive', target: link('Search Archive'), interaction: navigate('Search Archive', /^\/search$/) },
  { route: '/play', area: 'Chess lobby', control: 'Play against Stockfish', target: link('Play against Stockfish'), interaction: navigate('Play against Stockfish', /^\/play\/computer$/) },
  { route: '/play/computer', area: 'Computer game setup', control: 'Play as', target: label('Play as'), interaction: choice('Play as', 'Black') },
  { route: '/dashboard', area: 'Free learner home', control: 'Tactical Puzzles', target: link(/Tactical Puzzles/i), interaction: navigate('Tactical Puzzles', /^\/puzzles$/), role: 'free', demo: true },
])

export const uxModules = [publicUX, studentUX, coachUX, adminUX, sharedUX]
