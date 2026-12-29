import type { BrowserContext, Page } from 'playwright'
import { localTestPersonas } from '../../src/lib/qa-personas'
import { academySamples } from './academy-fixtures'
import { extensionSamples } from './academy-extension-samples'

function localOrigin(value: string) {
  const url = new URL(value)
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      !['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) throw Error('Expected a loopback test origin.')
  return url.origin
}

export const guideOrigin = localOrigin(process.env.QA_GUIDE_ORIGIN || 'http://localhost:3000')
export const base = localOrigin(process.env.QA_TARGET_ORIGIN || guideOrigin)
export type Role = 'guest' | 'student' | 'free' | 'coach' | 'admin' | 'guardian' | 'manager'
export type Outcome = 'Pass' | 'Fail' | 'Partial' | 'Blocked'
export type Result = { outcome: Outcome; evidence: string }
export type Check = (run: Run) => Promise<Result>
export interface Run {
  name: string
  fixtures: ReadonlySet<string>
  page(role?: Role): Promise<Page>
  visit(path: string, role?: Role): Promise<Page>
  contexts: Map<Role, BrowserContext>
  id: string
}
export const pass = (evidence: string): Result => ({ outcome: 'Pass', evidence })
export function verifiedChessAnswer(answer: string, observation: string): Result {
  return pass(observation + (answer.includes('AI provider unavailable.')
    ? ' The UI identified the locally verified fallback; hosted generation was unavailable.'
    : ' The configured provider supplied the exercise selection.'))
}
export const partial = (evidence: string): Result => ({ outcome: 'Partial', evidence })
export const fail = (evidence: string): Result => ({ outcome: 'Fail', evidence })
export const blocked = (evidence: string): Result => ({ outcome: 'Blocked', evidence })
export class MissingFixture extends Error {}
export class CheckFailure extends Error {}
export function verify(condition: unknown, message: string): asserts condition {
  if (!condition) throw new CheckFailure(message)
}
export function button(page: Page, name: string | RegExp) {
  return page.getByRole('button', { name, exact: typeof name === 'string' })
}
export function detailLinks(page: Page, route: string) {
  const selector = 'a[href^="' + route + '/"]'
  return page.locator(route === '/games' ? selector + ':not([href="/games/external"])' : selector).filter({ visible: true })
}
export async function openDetail(run: Run, route: string) {
  const page = await run.visit(route)
  const link = detailLinks(page, route).first()
  await link.waitFor({ state: 'visible' })
  const href = await link.getAttribute('href')
  verify(href && href.startsWith(route + '/'), 'No matching detail link.')
  await Promise.all([
    page.waitForURL((url) => url.pathname === new URL(href, base).pathname, {
      waitUntil: 'commit',
    }),
    link.click(),
  ])
  return page
}
export function credentials(role: Exclude<Role, 'guest'>) {
  const email = process.env['QA_' + role.toUpperCase() + '_EMAIL']
  const password = process.env['QA_' + role.toUpperCase() + '_PASSWORD']
  if (!email && !password) {
    if (role === 'guardian') {
      return { email: academySamples.guardian.email, password: academySamples.guardian.password }
    }
    if (role === 'manager') return { email: extensionSamples.manager.email, password: extensionSamples.manager.password }
    const seeded = localTestPersonas.find((persona) => persona.role === role)
    if (seeded) return {
      email: role === 'student' && process.env.QA_HOSTED_STRIPE === '1'
        ? extensionSamples.hostedBuyerEmail : seeded.email,
      password: seeded.password,
    }
  }
  if (!email || !password)
    throw new MissingFixture('Missing dedicated ' + role + ' account in QA environment.')
  return { email, password }
}
