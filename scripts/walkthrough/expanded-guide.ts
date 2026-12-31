import { academyModules } from './chanakkya-guide'
import { expect } from '@playwright/test'
import type { Locator, Page } from 'playwright'
import { base, pass, verify, type Check, type Role, type Run } from './context'
import { uiModules } from './ui-guide'
import { uxModules } from './ux-guide'
import { localDBModules } from './localdb-guide'
import { membershipReportModule } from './membership-report-guide'
import { managementModule } from './management-guide'
import { gameActivityModule } from './game-activity-guide'
import { staffAppModule } from './staff-app-guide'

type ProbeKind = 'heading' | 'text' | 'button' | 'link' | 'label' | 'placeholder' | 'field' | 'column' | 'switch'
type Probe = readonly [ProbeKind, string, string?]

export type GuideCheck = {
  id: string; role: Role; route: string; title: string; action: string; expected: string; evidence: string; run: Check
}

type GuideModule = { number: number; title: string; category: string; role: Role; checks: GuideCheck[] }

export const expandedModules: GuideModule[] = []
const focused = new WeakMap<Page, string>()

function module(number: number, title: string, category: string, role: Role) {
  const group: GuideModule = { number, title, category, role, checks: [] }
  expandedModules.push(group)
  return group
}

function add(group: GuideModule, check: Omit<GuideCheck, 'id' | 'role'> & { role?: Role }) {
  group.checks.push({ ...check, id: `${group.number}-${group.checks.length + 1}`, role: check.role ?? group.role })
}

async function stay(run: Run, route: string, role: Role) {
  const page = await run.page(role)
  if (focused.get(page) === route && page.url() === new URL(route, base).href) return page
  const work = await run.visit(route, role)
  focused.set(work, route)
  return work
}

function control(page: Page, kind: ProbeKind, name: string): Locator {
  const query = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  switch (kind) {
    case 'text': return page.getByText(query)
    case 'label': return page.getByLabel(query)
    case 'placeholder': return page.getByPlaceholder(query)
    case 'field': {
      const fieldPath = name.replaceAll('__', '.')
      return page.locator(`[id="field-${name}"], [data-path="${fieldPath}"], [data-field-path="${fieldPath}"]`)
    }
    case 'column': return page.locator('thead th, [role="columnheader"]').filter({ hasText: query })
    default: return page.getByRole(kind, { name: query })
  }
}

async function visible(page: Page, kind: ProbeKind, name: string) {
  await expect(control(page, kind, name).filter({ visible: true }).first()).toBeVisible({ timeout: 8500 })
}

function surface(group: GuideModule, route: string, feature: string, probes: readonly Probe[], role = group.role) {
  for (const [kind, name, purpose] of probes) {
    const description = purpose ?? name
    const label = kind === 'field' ? `the ${description} editor` : `the ${description} ${kind === 'text' ? 'content' : kind}`
    add(group, { route, role, title: `${feature} shows ${description}`,
      action: `Open ${route} and locate ${label}.`,
      expected: `${label.charAt(0).toUpperCase() + label.slice(1)} is visible on the page for this role.`,
      evidence: `Record the visible ${description} ${kind === 'field' ? 'field' : kind}.`,
      run: async run => {
        const page = await stay(run, route, role)
        try { await visible(page, kind, name) } catch { verify(false, `Missing visible ${kind} ${name} at ${route}.`) }
        return pass(`Chromium displayed the ${description} ${kind} at ${route}.`)
      },
    })
  }
}

function navigate(group: GuideModule, route: string, feature: string, target: string, label: string, role = group.role) {
  add(group, { route, role, title: `${feature} opens ${label}`,
    action: `Open ${route}, open the ${label} link in another tab and check the destination.`, expected: `The link opens ${target} on this site.`,
    evidence: 'Record the link label and browser destination.',
    run: async run => {
      const page = await stay(run, route, role)
      const links = page.locator(`a[href="${target}"]`)
      const link = links.filter({ visible: true }).first()
      if (role === 'admin') {
        await page.bringToFront()
        const reveal = async () => {
          if (await link.isVisible()) return
          const menu = page.getByRole('button', { name: 'Open Menu', exact: true }).filter({ visible: true }).first()
          if (await menu.isVisible()) await menu.click({ timeout: 5000 })
          const toggle = page.locator('.nav-group--collapsed').filter({ has: links }).first().locator('.nav-group__toggle')
          if (await toggle.isVisible()) await toggle.click({ timeout: 5000 })
        }
        await reveal()
        try { await expect(link).toBeVisible({ timeout: 5000 }) } catch {
          await page.reload({ waitUntil: 'domcontentloaded' })
          await reveal()
          await expect(link).toBeVisible({ timeout: 10000 })
        }
        const href = await link.getAttribute('href')
        verify(href === target, `The ${label} link does not point to ${target}.`)
        const tab = await page.context().newPage()
        try {
          const response = await tab.goto(href, { waitUntil: 'domcontentloaded', timeout: 45000 })
          verify(response?.ok(), `Opening ${target} returned HTTP ${response?.status() ?? 'unavailable'}.`)
          await expect(tab).toHaveURL(url => url.pathname === new URL(target, base).pathname)
          return pass(`The visible ${label} link destination opened successfully in another Chromium tab.`)
        } finally { await tab.close() }
      }
      await expect(link).toBeVisible({ timeout: 12000 })
      let destination: Page | undefined
      try {
        const expected = new URL(target, page.url())
        const context = page.context()
        const [opened, response] = await Promise.all([
          context.waitForEvent('page', { timeout: 30000 }).then(tab => { destination = tab; return tab }),
          context.waitForEvent('response', { timeout: 45000, predicate: response => {
            const url = new URL(response.url())
            return response.request().isNavigationRequest() && url.origin === expected.origin && url.pathname === expected.pathname
          } }),
          link.click({ modifiers: ['ControlOrMeta'], timeout: 12000 }),
        ])
        verify(response.ok(), `Opening ${target} returned HTTP ${response.status()}.`)
        await expect(opened).toHaveURL(url => url.origin === expected.origin && url.pathname === expected.pathname &&
          (!expected.search || url.search === expected.search), { timeout: 30000 })
        await opened.waitForLoadState('domcontentloaded', { timeout: 45000 })
        return pass(`The ${label} link opened ${target} in another Chromium tab.`)
      } finally {
        await destination?.close()
      }
    },
  })
}

function publicAccess(group: GuideModule, route: string, title: string, roles: readonly Role[]) {
  for (const role of roles) add(group, { route, role, title: `Public ${title} is available to ${role}`,
    action: `Open ${route} in a ${role} session and check the address and page content.`,
    expected: `The session stays on ${route} and displays the ${title} page.`, evidence: 'Record the address and visible feature heading.',
    run: async run => {
      const page = await stay(run, route, role)
      await expect(page).toHaveURL(new URL(route, base).href)
      await visible(page, 'heading', title)
      return pass(`The ${role} session stayed on ${route} and saw the ${title} heading.`)
    },
  })
}

function mobile(group: GuideModule, route: string, feature: string, heading: string, role = group.role) {
  add(group, { route, role, title: `${feature} fits a 390-pixel mobile viewport`,
    action: `Open ${route} at 390 by 844 pixels and check the ${heading} heading and horizontal scrolling.`,
    expected: `The ${heading} heading is visible and the page fits the viewport.`, evidence: 'Record viewport and document widths and the visible heading.',
    run: async run => {
      const page = await run.page(role)
      const size = page.viewportSize()
      try {
        await page.setViewportSize({ width: 390, height: 844 })
        await run.visit(route, role)
        await visible(page, 'heading', heading)
        const dimensions = await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth }))
        verify(dimensions.document <= dimensions.width + 1, `The ${feature} page measured ${dimensions.document}px at a ${dimensions.width}px viewport.`)
        return pass(`The ${heading} heading rendered at ${dimensions.width}px. Document width was ${dimensions.document}px.`)
      } finally { if (size) await page.setViewportSize(size) }
    },
  })
}

function interact(group: GuideModule, route: string, title: string, action: string, observed: Probe, perform: (page: Page) => Promise<unknown>, role = group.role, restore?: (page: Page) => Promise<unknown>) {
  const [kind, name] = observed
  add(group, { route, role, title, action, expected: `${name} is visible after the interaction.`,
    evidence: `Record the ${kind} after completing the browser action.`, run: async run => {
      const page = await run.visit(route, role)
      await perform(page)
      try { await visible(page, kind, name) } catch { verify(false, `After the interaction at ${route}, the ${name} ${kind} was missing.`) }
      await restore?.(page)
      return pass(`Completed the browser action at ${route} and observed ${name}.`)
    },
  })
}

const press = (name: string) => (page: Page) => control(page, 'button', name).filter({ visible: true }).first().click({ timeout: 5000 })
const fill = (placeholder: string, value: string) => (page: Page) => control(page, 'placeholder', placeholder).filter({ visible: true }).first().fill(value, { timeout: 5000 })

const H = (name: string): Probe => ['heading', name]
const T = (name: string): Probe => ['text', name]
const B = (name: string): Probe => ['button', name]
const L = (name: string): Probe => ['link', name]
const P = (name: string): Probe => ['placeholder', name]
const A = (name: string): Probe => ['label', name]

// The independently selected fields describe what staff can configure on each form.
// Each check reads a real Admin control. None of these form probes save a document.
function editor(group: GuideModule, slug: string, name: string, fields: readonly (string | [string, string])[], route = `/admin/collections/${slug}/create`) {
  surface(group, route, name, fields.map(field => typeof field === 'string'
    ? ['field', field, field.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()]
    : ['field', ...field]), 'admin')
}

function table(group: GuideModule, slug: string, name: string, columns: readonly string[]) {
  surface(group, `/admin/collections/${slug}`, name, columns.map(column => ['column', column]), 'admin')
}

function recordFields(group: GuideModule, slug: string, feature: string, fields: readonly [string, string][]) {
  const route = `/admin/collections/${slug}`
  for (const [field, label] of fields) add(group, { route, title: `${feature} records ${label}`,
    action: `Open ${route}, open the first saved record, and inspect the ${label} field.`,
    expected: `The saved record displays ${label}.`, evidence: 'Record the visible field label without copying personal data.',
    run: async run => {
      let page = await run.page('admin')
      if (!new URL(page.url()).pathname.startsWith(route + '/')) {
        page = await run.visit(route, 'admin')
        const detail = page.locator(`tbody a[href^="${route}/"]`).first()
        await expect(detail).toBeVisible({ timeout: 6000 })
        const href = await detail.getAttribute('href')
        verify(href && href.startsWith(route + '/'), 'The saved record has no Admin detail link.')
        page = await run.visit(href, 'admin')
      }
      await visible(page, 'field', field)
      return pass(`The ${label} field was visible in a saved ${feature.toLowerCase()} record.`)
    },
  })
}

export function expandedProcedures() {
  return Object.fromEntries(expandedModules.flatMap(group => group.checks.map(check => [check.id, check.run])))
}

const admissions = module(39, 'Admin admissions, learners and attendance', 'admin', 'admin')
editor(admissions, 'users', 'Learner record', ['name', 'email', 'password', 'roles', 'guardians', 'guardianReportNote', 'plan', 'isPremium', 'subscriptionExpiresAt', 'billingCycle'])
table(admissions, 'users', 'Learner directory', ['Name', 'Email'])
editor(admissions, 'branches', 'Branch record', ['name', 'location', 'managers'])
editor(admissions, 'batches', 'Batch enrollment', ['name', 'branch', 'level', 'scheduleDays', 'timing', 'startsAtLocal', 'endsAtLocal', 'coaches', 'students', 'isActive'])
editor(admissions, 'attendance-sessions', 'Class attendance session', ['sessionDate', 'batch', 'coach', 'topic', 'notes'])
editor(admissions, 'attendance-records', 'Attendance record', ['session', 'student', 'batch', 'sessionDate', 'status', 'remarks'])
recordFields(admissions, 'guardian-reports', 'Guardian report', [['student', 'student'], ['month', 'report month'], ['classesAttended', 'classes attended'], ['puzzlesSolved', 'puzzles solved'], ['quizzesCompleted', 'quizzes completed'], ['puzzleRating', 'puzzle rating']])
table(admissions, 'attendance-leave-requests', 'Leave request queue', ['Student', 'Batch', 'Date'])
table(admissions, 'contact', 'Admission inquiries', ['Name', 'Email', 'Subject'])

const finance = module(40, 'Admin fees, payments and coaching operations', 'admin', 'admin')
editor(finance, 'academy-fees', 'Academy fee entry', ['title', 'student', 'amount', 'currency', 'dueOn', 'status'])
editor(finance, 'academy-fee-schedules', 'Recurring fee setup', ['title', 'student', 'amount', 'currency', 'startsIn', 'dueDay', 'active'])
editor(finance, 'payments', 'Payment ledger entry', ['user', 'amount', 'currency', 'status', 'gateway', 'bookingType', 'planName', 'orderId', 'paymentId', 'failureReason', 'notes'])
editor(finance, 'one-on-one-sessions', 'Private coaching record', ['student', 'coach', 'scheduledAt', 'durationMins', 'sessionType', 'studentGoals', 'pgnForReview', 'meetLink', 'status', 'amount', 'paymentCurrency'])
table(finance, 'academy-fees', 'Fee ledger', ['Student', 'Amount', 'Currency', 'Due On', 'Status'])
table(finance, 'audit-logs', 'Audit history', ['Action', 'Severity', 'User'])
surface(finance, '/admin/whatsapp-fee-reminders', 'Fee reminder management', [H('WhatsApp Fee Reminders'), B('Check connection'), B('Send test message'), H('Message preview'), H('Delivery history'), B('Refresh history'), A('Search by student or fee'), T('8:30 a.m. IST')])

const publishing = module(41, 'Admin curriculum, publishing and chess library', 'admin', 'admin')
editor(publishing, 'courses', 'Course editor', ['title', 'description', 'thumbnail', 'level', 'isPremium', 'estimatedHours', 'prerequisites', 'isPublished', 'order'])
editor(publishing, 'video-classes', 'Video lesson editor', ['title', 'coach', 'description', 'youtubeUrl', 'directVideoUrl', 'previewYoutubeUrl', 'isPremium', 'duration', 'difficulty', 'category', 'thumbnail', 'order', 'isPublished'])
editor(publishing, 'quizzes', 'Quiz publisher', ['title', 'batch', 'published'])
editor(publishing, 'classrooms', 'Live classroom editor', ['title', 'batch', 'coach', 'startsAt', 'videoUrl', 'active', 'fen'])
editor(publishing, 'daily-puzzles', 'Puzzle editor', ['title', 'puzzleDate', 'fen'])
add(publishing, { route: '/admin/collections/daily-puzzles/create', title: 'Puzzle side to move is derived from the position',
  action: 'Open the new puzzle editor and check that the FEN can be entered without a separate side-to-move control.',
  expected: 'The FEN input is visible. The system-managed side-to-move field does not appear in the form.',
  evidence: 'Record the visible FEN input and presence or absence of a separate side-to-move field.',
  run: async run => {
    const page = await stay(run, '/admin/collections/daily-puzzles/create', 'admin')
    await visible(page, 'field', 'fen')
    await expect(control(page, 'field', 'whoToMove').filter({ visible: true })).toHaveCount(0)
    return pass('The editor showed FEN and kept the derived side-to-move field out of the form.')
  },
})
editor(publishing, 'daily-puzzles', 'Puzzle editor', ['difficulty', 'theme', 'rating', 'solutionPgn', 'solutionExplanation'])
editor(publishing, 'categories', 'Publishing category', ['title'])
editor(publishing, 'pages', 'Website page editor', ['title'])
editor(publishing, 'posts', 'Article editor', ['title'])
editor(publishing, 'media', 'Media editor', ['alt', 'caption'])
table(publishing, 'video-classes', 'Video library', ['Difficulty', 'Category', 'Premium Content', 'Published'])
table(publishing, 'courses', 'Curriculum catalog', ['Title', 'Level'])
table(publishing, 'games', 'Curated game archive', ['Title'])
editor(publishing, 'game-reviews', 'Game feedback editor', ['student', 'game', 'requestNote', 'status', 'assignedCoach', 'coachFeedback', 'annotatedPgn', 'keyMistakes', 'studyPlan'])

const settings = module(42, 'Admin competition and site settings', 'admin', 'admin')
editor(settings, 'tournaments', 'Tournament setup', ['name', 'category', 'type', 'format', 'startDate', 'endDate', 'location', 'bannerImage'])
surface(settings, '/admin/collections/tournaments/create', 'Tournament setup', [T('Tournament Description & Standings Summary')])
editor(settings, 'tournaments', 'Tournament setup', ['externalLink', 'isFeatured', 'registrationOpen', 'maxParticipants', 'entryFee', 'prizePool'])
surface(settings, '/admin/collections/simuls', 'Exhibition archive', [H('Simuls'), B('Columns'), B('Filters'), P('Search by Title')])
editor(settings, 'progress', 'Learner progress record', ['user', 'videoClass', 'course', 'watchPercent', 'completedAt', 'notes'])
editor(settings, 'notifications', 'Notification record', ['user', 'type', 'message', 'link', 'isRead'])
editor(settings, 'achievements', 'Achievement record', ['title', 'studentName', 'description', 'image'])
editor(settings, 'academy-branding', 'Branding settings', ['displayName', 'logo', 'canonicalHost', 'darkAccent', 'lightAccent'], '/admin/globals/academy-branding')
editor(settings, 'ai-settings', 'AI settings', ['enabled', 'provider', 'model', 'coachPersona'], '/admin/globals/ai-settings')
surface(settings, '/admin/globals/payment-settings', 'Payment configuration', [T('Fee Structure & Model'), T('Bank & WhatsApp Transfer'), T('Checkout'), B('Save')])
surface(settings, '/admin/globals/header', 'Public header navigation editor', [H('Header'), T('Nav Items')])
surface(settings, '/admin/globals/footer', 'Public footer navigation editor', [H('Footer'), T('Link Sections')])

const adminNavigation = module(43, 'Admin navigation and management handoffs', 'admin', 'admin')
for (const [target, label] of [
  ['/admin/branch-schedules', 'Branch Schedules'], ['/admin/tournament-pairings', 'Tournament Pairings'],
  ['/admin/exhibitions', 'Simultaneous Exhibitions'], ['/admin/ai-tools', 'Admin AI Tools'],
  ['/admin/whatsapp-fee-reminders', 'WhatsApp Fee Reminders'], ['/admin/globals/academy-branding', 'Academy Branding'],
  ['/admin/globals/payment-settings', 'Payment Settings'], ['/admin/collections/users', 'Users'],
  ['/admin/collections/academy-fees', 'Academy Fees'], ['/admin/collections/audit-logs', 'Audit Logs'],
] as const) navigate(adminNavigation, '/admin', 'Admin Dashboard', target, label)

const publicSite = module(32, 'Public academy, enrollment and site information', 'content', 'guest')
surface(publicSite, '/tools', 'Chess tools', [H('A Complete Chess Ecosystem')])
surface(publicSite, '/roadmap', 'Learning roadmap', [H('The Road to Chess Mastery'), H('Beginner Foundations'), H('Intermediate Tactician'), H('Advanced Strategist'), H('Master / Tournament Elite')])
surface(publicSite, '/', 'Academy homepage', [H('Meet the coaching team'), H('Student achievements'), H('Our four branches'), B('Request a trial')])
surface(publicSite, '/events', 'Events calendar', [H('Upcoming Tournaments & Events')])
surface(publicSite, '/puzzles', 'Puzzle archive', [H('Puzzle Archive')])
surface(publicSite, '/faq', 'Frequently asked questions', [B('Who can join online classes?')])
surface(publicSite, '/login', 'Sign-in form', [H('Welcome Back'), A('Email Address'), A('Password'), B('Sign In to Account')])
surface(publicSite, '/register', 'Application account form', [A('Full Name'), A('Email'), A('Password')])
surface(publicSite, '/register', 'New learner registration', [H('Create an Account'), A('Confirm Password'), B('Join Academy Now')])
surface(publicSite, '/contact', 'Admissions inquiry form', [H('Contact & Admissions'), H('Academy Campus'), H('Direct Phone & WhatsApp'), H('Official Admissions Email'), H('Send us an Inquiry'), B('Book Free Assessment'), B('Beginner Foundation Course'), B('1-on-1 Masterclass'), B('Tournament Prep'), B('General Inquiry'), A('Your Name'), A('Email Address'), A('Phone / WhatsApp'), A('Subject'), A('Detailed Message'), B('Send Message')])
surface(publicSite, '/plans', 'Monthly coaching fees', [H('Coaching fees'),H('In person'),H('Online worldwide'),T('₹700'),T('₹2,000–₹7,000'),L('Arrange payment on WhatsApp'),L('Ask about private coaching rates')])
mobile(publicSite, '/', 'Public homepage', 'Chanakkya Chess Academy')
mobile(publicSite, '/plans', 'Pricing page', 'Coaching fees')
publicAccess(publicSite, '/plans', 'Invest in Your Chess Excellence', ['student', 'coach', 'admin'])
mobile(publicSite, '/contact', 'Admissions on a phone', 'Send us an Inquiry')
mobile(publicSite, '/register', 'New learner registration', 'Create an Account')
surface(publicSite, '/plans', 'Contact the coach', [L('Call +91 96292 23331')])

const publicLearning = module(33, 'Public curriculum, competitions and school news', 'content', 'guest')
surface(publicLearning, '/courses', 'Curriculum catalog', [T('Structured learning paths from Chanakkya Chess Academy'), H('Courses Coming Soon'), T('Our structured course library is being prepared'), L('Browse Video Classes Instead')])
surface(publicLearning, '/courses', 'Course library', [H('Chess Courses')])
surface(publicLearning, '/video-classes', 'Video learning options', [L('Login to Access'), L('Browse Lessons'), L('View Plans'), T('Comprehensive video library')])
surface(publicLearning, '/video-classes', 'Unpublished lessons', [H('No lessons found'), T('Try using broader terms'), B('Clear all filters')])
for (const level of ['all', 'beginner', 'intermediate', 'advanced']) {
  add(publicLearning, { route: '/video-classes', title: 'Video difficulty filter selects ' + level,
    action: 'Choose ' + level + ' in the difficulty list.', expected: 'The selected level persists and the lesson results resolve.',
    evidence: 'Record the selected difficulty and the empty library message.',
    run: async run => {
      const page = await stay(run, '/video-classes', 'guest')
      const select = page.locator('select').filter({ has: page.locator('option[value="all"]') }).first()
      await select.selectOption(level)
      await expect(select).toHaveValue(level)
      await expect.poll(() => new URL(page.url()).searchParams.get('difficulty')).toBe(level === 'all' ? null : level)
      await visible(page, 'heading', 'No lessons found')
      return pass('Selected ' + level + ' and saw the empty library state.')
    } })
}
surface(publicLearning, '/video-classes', 'Video browsing controls', [H('Master Chess with Video Lessons'), B('All Categories'), B('Opening'), B('Middlegame'), B('Endgame'), B('Tactics'), B('Strategy'), B('Analysis'), P('What would you like to learn today?')])
surface(publicLearning, '/posts', 'Public school articles', [H('Articles & Chess Insights'), H('Articles Coming Soon'), T('Our coaches are preparing new strategy guides'), L('Explore Courses'), L('Solve Daily Puzzle')])
surface(publicLearning, '/search', 'Public site search', [H('Search'), P('Search')])
add(publicLearning, { route: '/video-classes', title: 'Search and clear an unmatched video query',
  action: 'Search for an unpublished lesson, then clear all filters.', expected: 'The empty response appears and clearing resets the search.',
  evidence: 'Record the search text before and after reset.',
  run: async run => {
    const page = await run.visit('/video-classes')
    const input = page.getByPlaceholder('What would you like to learn today?')
    await input.fill('Unpublished QA lesson')
    await expect(input).toHaveValue('Unpublished QA lesson')
    await visible(page, 'heading', 'No lessons found')
    await page.getByRole('button', { name: 'Clear all filters' }).click()
    await expect(input).toHaveValue('')
    return pass('Video search accepted the query and Clear all filters reset it.')
  } })
surface(publicLearning, '/tournaments', 'Public tournament calendar', [L('Riverside Junior Rapid')], 'student')
surface(publicLearning, '/tournaments/riverside-junior-rapid', 'Public rapid event', [H('Riverside Junior Rapid')], 'student')
add(publicLearning, { route: '/courses', title: 'Course catalog opens Browse Video Classes Instead',
  action: 'Activate Browse Video Classes Instead in the empty course library.', expected: 'The academy video library opens with its filter controls.',
  evidence: 'Record the resulting URL and the lesson heading.',
  run: async run => {
    const page = await run.visit('/courses')
    const destination = new URL('/video-classes', page.url()).href
    const browse = page.getByRole('link', { name: 'Browse Video Classes Instead', exact: true })
    await expect(browse).toHaveAttribute('href', '/video-classes')
    await browse.click()
    await page.waitForURL(destination, { timeout: 45000, waitUntil: 'domcontentloaded' })
    await visible(page, 'heading', 'Master Chess with Video Lessons')
    await visible(page, 'button', 'All Categories')
    return pass('The empty course catalog opened ' + destination + ' with lesson filters.')
  } })
publicAccess(publicLearning, '/courses/free-chess-orientation', 'Free Chess Orientation', ['student', 'coach', 'admin'])
publicAccess(publicLearning, '/tournaments/riverside-junior-rapid', 'Riverside Junior Rapid', ['student', 'coach', 'admin'])
publicAccess(publicLearning, '/posts', 'Articles & Chess Insights', ['student', 'coach', 'admin'])
mobile(publicLearning, '/courses', 'Curriculum cards', 'Chess Courses')
mobile(publicLearning, '/video-classes', 'Recorded video catalog', 'Master Chess with Video Lessons')

const chessTools = module(34, 'Public board tools, games and practice', 'chess', 'guest')
surface(chessTools, '/puzzles', 'Daily puzzle practice', [B('Reset'), B('Hint'), B('View Solution & Walkthrough'), B('Mute board sound effects')])
surface(chessTools, '/fen-converter', 'FEN and PGN studio', [A('Game notation (PGN)'), B('Load PGN'), B('Mute board sound effects')])
surface(chessTools, '/games', 'Tournament game explorer', [H('Tournament & Student Games'), B('Popular Tournaments'), B('Student Games'), B('Masterclasses'), B('Saved'), P('Search player, opening, event'), B('1-0'), B('0-1'), L('Review Chess.com or Lichess games')], 'student')
surface(chessTools, '/games/external', 'External game review entry point', [H('Review external games'), L('Games archive'), T('Practice today')], 'student')
surface(chessTools, '/fen-converter', 'Position editor controls', [H('Board Editor & Position Analysis'), H('AI Grandmaster Breakdown'), H('Import PGN'), B('Undo'), B('Redo'), B('Initial Board'), B('Clear Board'), B('Copy FEN'), T('Free Edit Mode'), P('Paste or type FEN string here'), L('Lichess Analysis'), L('Lichess Editor')])
surface(chessTools, '/play', 'Friend game lobby', [H('Play Chess with a Friend'), H('Choose Time Control'), H('Select Your Color'), H('Your Player Name'), B('Standard rapid match'), B('5 min + 3 sec increment'), B('Pure analysis'), P('Enter your name or handle'), L('Play against Stockfish')], 'student')
surface(chessTools, '/play/computer', 'Computer game lobby', [H('Play against Stockfish'), A('Opponent'), A('Play as'), A('Stockfish level'), B('Start game'), L('Play with a friend')], 'student')
surface(chessTools, '/leaderboard', 'Academy standings', [H('Academy Leaderboard'), H('Puzzle Champions'), H('Attendance Stars')])
interact(chessTools, '/games', 'Game explorer finds the seeded Catalan opening', 'Search the tournament and student game archive for Catalan Opening.', L('Catalan Opening'), fill('Search player, opening, event', 'Catalan Opening'), 'student')
interact(chessTools, '/fen-converter', 'Board flip changes the orientation label', 'Click Flip (White) in the position editor.', B('Flip (Black)'), press('Flip (White)'))
interact(chessTools, '/puzzles', 'Puzzle sound toggle announces the new preference', 'Mute puzzle board sound and observe the inverse control.', B('Enable board sound effects'), press('Mute board sound effects'), chessTools.role, press('Enable board sound effects'))
navigate(chessTools, '/play', 'Friend lobby', '/play/computer', 'Play against Stockfish', 'student')
navigate(chessTools, '/play/computer', 'Computer lobby', '/play', 'Play with a friend', 'student')
navigate(chessTools, '/games', 'Game archive', '/games/external', 'Review external games', 'student')
mobile(chessTools, '/play', 'Friend game lobby', 'Play Chess with a Friend', 'student')

const learner = module(35, 'Student portal overview, navigation and personal learning', 'academy', 'student')
surface(learner, '/dashboard', 'Student learning overview', [H('Student Dashboard'), H('My Batches'), H('Homework'), H('Game Reviews'), H('Practice & Play'), H('Daily Puzzle'), H('Play a Friend'), H('Video Classes'), H('Games Explorer'), H('Payment settings'), H('Upcoming 1-on-1 Classes'), H('Advanced Training Sampler'), T('Riverside Foundations'), T('Westside Endgame Workshop'), T('Online Rapid Preparation'), B('Active'), B('Reviewed'), B('All (6)'), A('Preferred payment region'), L('Live Attendance')])
for (const [target, label] of [
  ['/dashboard/classrooms', 'Live Classrooms'], ['/dashboard/quizzes', 'Quizzes'], ['/dashboard/attendance', 'My Attendance'],
  ['/dashboard/book-session', 'Private Coaching'], ['/dashboard/fees', 'Academy Fees'],
] as const) navigate(learner, '/dashboard', 'Student Dashboard', target, label)
mobile(learner, '/dashboard/fees', 'Student fees', 'Academy fees')

const learnerOperations = module(36, 'Student class, homework, assessments, fees and guardian reports', 'academy', 'student')
surface(learnerOperations, '/dashboard/classrooms', 'Student classrooms', [H('Live classrooms'), H('Forks and double attacks'), H('Rook endgame technique'), H('Pins, forks and safe king moves'), H('Convert a rook endgame'), H('Calculate under the rapid clock'), B('Upcoming & Live'), B('Past Sessions')])
surface(learnerOperations, '/dashboard/quizzes', 'Available academy quizzes', [H('Academy quizzes'), L('Forks and double attacks quiz'), L('Convert a rook endgame quiz'), L('Calculate under the rapid clock quiz')])
surface(learnerOperations, '/dashboard/quizzes', 'Quiz progress', [H('Ready to take'), L('Planning under time pressure practice quiz'), L('Rook endgame technique quiz')])
surface(learnerOperations, '/dashboard/fees', 'Student fee records', [H('Academy fees'), T('Saturday Tactics Club academy fee'), T('Wednesday Endgame Lab academy fee'), T('Sunday Tournament Squad academy fee'), T('paid'), B('Pay')])
surface(learnerOperations, '/dashboard/fees', 'Fee workspace', [H('Due & Overdue'), H('Payment History'), H('Payment settings'), A('Preferred payment region')])
surface(learnerOperations, '/dashboard/book-session', 'Private coaching booking', [H('Book Your 1-on-1 Chess Class'), H('Select Coaching Format & Duration'), H('Personalized 1-on-1 Coaching'), H('Quick Focus Session'), H('Deep-Dive Masterclass'), H('Monthly 4-Session Pack'), H('Choose Your Chess Topic / Focus Area'), H('Opening Repertoire & Prep'), H('Middlegame Strategy & Planning'), T('Choose Coach'), T('Choose Day'), B('Your Head Coach')])
surface(learnerOperations, '/dashboard/attendance', 'Student leave workflow', [H('My leave requests')])
surface(learnerOperations, '/dashboard/guardian', 'Linked guardian reports', [H('Guardian progress reports'), B('Ananya Rao'), B('Aarav Mehta'), T('Monthly Reports')], 'guardian')
interact(learnerOperations, '/dashboard/guardian', 'Guardian can switch to Aarav’s linked report', 'Select the Aarav Mehta learner tab in Guardian reports.', H('Aarav Mehta'), press('Aarav Mehta'), 'guardian')
mobile(learnerOperations, '/dashboard/quizzes', 'Student quiz cards', 'Academy quizzes')

const coachHome = module(37, 'Coach dashboard, assigned roster and classroom delivery', 'academy', 'coach')
surface(coachHome, '/coach', 'Coach overview', [H('Coach Dashboard'), H('Upcoming 1-on-1 sessions'), H('My active batches'), H('Riverside Foundations'), H('Westside Endgame Workshop'), H('Online Rapid Preparation')])
surface(coachHome, '/coach/students', 'Assigned student roster', [H('My students'), B('Roster'), B('Homework Tracker'), P('Search students or groups'), A('Filter by batch'), B('All Plans'), B('Beginner'), B('Intermediate'), B('Advanced'), B('Free Tier'), ['column', 'Membership Plan'], ['column', 'Enrolled Batches'], B('Copy Email')])
interact(coachHome, '/coach/students', 'Coach can find Meera by name', 'Search the assigned roster for Meera Iyer.', T('Meera Iyer'), fill('Search students or groups', 'Meera Iyer'))
interact(coachHome, '/coach/students', 'Coach can find an enrolled learner by email', 'Search the assigned roster for the Intermediate membership email.', T('Arjun Varma'), fill('Search students or groups', 'intermediate@yourchessacademy.com'))
interact(coachHome, '/coach/students', 'Advanced plan filter retains the advanced demo learner', 'Click the Advanced membership filter in the Coach roster.', T('Isha Menon'), press('Advanced'))
for (const [target, label] of [
  ['/coach/reviews', 'Game Reviews'], ['/coach/students', 'My Students'], ['/coach/attendance', 'Attendance Hub'],
  ['/coach/classrooms', 'Live Classrooms'], ['/coach/schedule', 'Schedule'], ['/coach/tournaments', 'Tournaments'],
  ['/coach/exhibitions', 'Exhibitions'], ['/coach/ai-tools', 'Coaching AI Tools'],
] as const) navigate(coachHome, '/coach', 'Coach Dashboard', target, label)

const coachOperations = module(38, 'Coach attendance, homework, schedules, reviews and events', 'coaching', 'coach')
surface(coachOperations, '/coach/classrooms', 'Coach classrooms', [H('Live classrooms'), H('Pins, forks and safe king moves'), H('Convert a rook endgame'), H('Calculate under the rapid clock')])
surface(coachOperations, '/coach/exhibitions', 'Coach exhibition management', [T('Riverside Coach Challenge')])
surface(coachOperations, '/coach/attendance', 'Attendance workspace', [H('Attendance Hub'), H('Coach Attendance Workspace'), H('Student leave requests'), T('Select Batch'), T('Session Date'), A('Session Topic'), A('Coach Notes'), B('Mark All Present'), B('Mark All Absent'), P('Search student'), B('Save & Finalize Attendance')])
surface(coachOperations, '/coach/reviews', 'Review queue', [H('Game Review Queue'), P('Search by student, game title, or note'), B('Pending'), B('In Progress'), B('Completed'), B('Sort: Newest')])
surface(coachOperations, '/coach/schedule', 'Coach schedule', [H('Academy schedule'), B('Weekly Timetable'), B('By Branch')])
surface(coachOperations, '/coach/tournaments', 'Coach tournament pairing workspace', [H('Tournament pairings'), H('No academy tournaments configured yet')])
surface(coachOperations, '/coach/exhibitions', 'Coach exhibition controls', [H('Host an exhibition'), H('Your exhibitions'), A('Exhibition name'), A('Number of boards'), A('Time per player'), B('Create exhibition'), L('Host board')])
surface(coachOperations, '/coach/ai-tools', 'Coaching AI desk', [H('Coaching AI Tools'), B('Course Curriculum Planner'), B('Student Evaluation & Report'), B('PGN Annotator & Auditor'), B('Tournament Broadcast Drafter'), B('Load Sample'), H('Syllabus Generation Parameters'), A('Target Level'), A('Core Chess Topic'), A('Duration (Weeks)'), A('Pedagogical Focus'), B('Generate Structured Course')])
mobile(coachOperations, '/coach/reviews', 'Coach review queue', 'Game Review Queue')
mobile(coachOperations, '/coach/schedule', 'Coach timetable', 'Academy schedule')
interact(coachOperations, '/coach/reviews', 'Coach review search can find Aarav’s assigned game review', 'Enter Aarav Mehta in the review queue search.', H('Aarav Mehta'), fill('Search by student, game title, or note', 'Aarav Mehta'))

surface(adminNavigation, '/admin', 'Admin management shortcuts', [H('Admin Dashboard'), H('Academy & Students'), H('Chess & Learning'), H('Content & Media'), H('Communications & Logs'), H('Academy Admin')])
surface(adminNavigation, '/admin/branch-schedules', 'Academy-wide schedule editor', [H('Manage branch schedules'), H('Online Academy'), H('Westside Chess Studio'), H('Riverside Chess Centre'), A('Start (IST)'), A('End (IST)'), B('Save schedule')])
surface(adminNavigation, '/admin/tournament-pairings', 'Tournament director workspace', [H('Tournament pairings')])
surface(adminNavigation, '/admin/exhibitions', 'Academy exhibition hosting', [H('Simultaneous exhibitions'), H('Host an exhibition'), H('Your exhibitions'), A('Exhibition name'), A('Number of boards'), A('Time per player'), B('Create exhibition')])
surface(adminNavigation, '/admin/ai-tools', 'Admin AI workspace', [H('Admin AI Tools'), B('Load Sample'), B('Course Curriculum Planner'), B('Student Evaluation & Report'), B('PGN Annotator & Auditor'), B('Tournament Broadcast Drafter'), A('Target Level'), A('Core Chess Topic'), A('Duration (Weeks)'), A('Pedagogical Focus'), B('Generate Structured Course')])

const access = module(44, 'Public policies, private-route handoffs and responsive checks', 'auth', 'guest')
surface(access, '/privacy', 'Privacy policy disclosures', [H('Privacy Policy'), H('Information We Collect'), H('Payment Processing Security'), H('Cookies and Local Storage'), H('Data Retention & Student Rights'), L('Back to Home')])
surface(access, '/terms', 'Academy terms', [H('Terms of Service'), H('Eligibility and Minor Registration'), H('Subscription Plans, Billing & Payment Options'), H('Fair Play & Anti-Cheating Regulations')])
surface(access, '/refund-policy', 'Refund terms', [H('Refund & Cancellation Policy'), H('Coaching Sessions Rescheduling & Cancellations'), H('Processing of Approved Refunds'), H('Support Inquiries')])
surface(access, '/achievements', 'Public achievement showcase', [H('Student Achievements'), T('Jananisree Lokeshkumar'), T('Under-7 state and national player'), T('Our players in Canada')])
for (const [route, role, destination] of [
  ['/dashboard/quizzes', 'guest', '/login'], ['/dashboard/fees', 'guest', '/login'],
  ['/dashboard/book-session', 'coach', '/coach'], ['/dashboard/attendance', 'admin', '/management'],
  ['/coach/schedule', 'guest', '/coach/sign-in'], ['/coach/ai-tools', 'student', '/dashboard'],
  ['/coach/attendance', 'admin', '/management'], ['/admin/whatsapp-fee-reminders', 'student', '/dashboard'],
  ['/admin/branch-schedules', 'coach', '/coach'], ['/admin/tournament-pairings', 'guest', '/admin/login'],
] as const) add(access, { route, role, title: `${role} cannot open ${route} directly`,
  action: `Open ${route} as ${role}. Check the redirect without switching accounts.`,
  expected: `The browser lands on ${destination} and private content stays out of view.`,
  evidence: 'Record the final route in this role’s Chromium context.', run: async run => {
    const page = await run.page(role)
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(url => url.pathname === destination, { timeout: 7000 })
    return pass(`${role} was redirected from ${route} to ${destination}.`)
  },
})

const academyJobs = module(45, 'Follow-ups, booking availability and operational evidence', 'academy', 'admin')
editor(academyJobs, 'coach-availability', 'Coach slot availability', ['coach', 'scheduleDays', 'startTime', 'endTime', 'slotDurationMins', 'isActive'])
editor(academyJobs, 'puzzle-attempts', 'Puzzle activity record', ['user', 'puzzle', 'solved', 'timeMs', 'movesPlayed', 'ratingBefore', 'ratingAfter', 'ratingChange'])
for (const [slug, title] of [
  ['redirects', 'Redirects'], ['forms', 'Forms'], ['form-submissions', 'Form Submissions'], ['search', 'Search Results'],
  ['online-games', 'Online Games'], ['quiz-attempts', 'Quiz Attempts'], ['academy-checkout-orders', 'Academy Checkout Orders'],
  ['homework', 'Homework'], ['puzzle-attempts', 'Puzzle Attempts'], ['progress', 'Progresses'],
] as const) navigate(academyJobs, '/admin', 'Operations navigation', `/admin/collections/${slug}`, title)
surface(academyJobs, '/dashboard/attendance', 'Student attendance records', [H('Monthly Attendance'), H('Recent Sessions'), T('Demo record: school sports day.'), T('Present'), T('Late'), T('Excused')], 'student')
interact(academyJobs, '/coach/ai-tools', 'Coach can load an example curriculum input', 'Click Load Sample in the Course Curriculum Planner and inspect the prefilled opening topic.', H('Syllabus Generation Parameters'), async page => {
  await press('Load Sample')(page)
  const topic = page.getByLabel('Core Chess Topic').filter({ visible: true }).first()
  await expect(topic).not.toHaveValue('', { timeout: 5000 })
}, 'coach')
interact(academyJobs, '/coach/ai-tools', 'The PGN audit tab opens the game input', 'Click PGN Annotator & Auditor and inspect the tab-specific PGN field.', B('PGN Annotator & Auditor'), async page => {
  await press('PGN Annotator & Auditor')(page)
  await expect(page.locator('#ai-pgn, textarea').filter({ visible: true }).first()).toBeVisible({ timeout: 5000 })
}, 'coach')
interact(academyJobs, '/coach/students', 'Coach homework tab opens the assignment workspace', 'Open Homework Tracker in the roster and locate the assignment action.', B('Assign Homework'), press('Homework Tracker'), 'coach')
interact(academyJobs, '/dashboard', 'Student homework history shows a completed coaching review', 'Open the Reviewed tab in the student homework section.', T('Calculate under the rapid clock · Homework'), press('Reviewed'), 'student')
interact(academyJobs, '/admin/globals/payment-settings', 'Stripe settings stay inside the payment configuration tab', 'Open Stripe Config and inspect the publishable-key control without changing it.', ['field','stripePublishableKey'], async page => {
  const tab = page.getByText('Stripe Config', { exact: true }).filter({ visible: true }).first()
  await tab.click({ timeout: 5000 })
})

expandedModules.push(...uiModules, ...uxModules, ...localDBModules, membershipReportModule, staffAppModule, managementModule, gameActivityModule, ...academyModules)
expandedModules.sort((left, right) => left.number - right.number)
