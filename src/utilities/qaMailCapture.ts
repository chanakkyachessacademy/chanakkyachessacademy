import type { PayloadEmailAdapter } from 'payload'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

export function qaMailCaptureEnabled() {
  if (process.env.QA_MAIL_CAPTURE !== '1') return false
  if (process.env.NODE_ENV === 'development') return true
  try {
    const origin = new URL(process.env.NEXT_PUBLIC_SERVER_URL ?? '')
    const db = new URL(process.env.DATABASE_URL ?? '')
    const local = (host: string) => ['localhost', '127.0.0.1', '[::1]'].includes(host)
    return process.env.QA_DISPOSABLE_DATA === '1' && local(origin.hostname) &&
      db.protocol === 'mongodb:' && local(db.hostname) && /^\/chess_qa_[a-z0-9_]+$/.test(db.pathname) &&
      !db.search && !process.env.RESEND_API_KEY
  } catch {
    return false
  }
}
export const qaMailCapture: PayloadEmailAdapter = () => ({
  name: 'local-qa-capture',
  defaultFromAddress: 'academy@example.invalid',
  defaultFromName: 'Academy QA',
  async sendEmail(message) {
    const dir = path.resolve('test-results/chess-walkthrough/mail')
    await mkdir(dir, { recursive: true })
    const id = randomUUID()
    const { to, subject, text, html } = message
    await writeFile(path.join(dir, id + '.json'), JSON.stringify({ to, subject, text, html }), {
      flag: 'wx',
      mode: 0o600,
    })
    return { messageId: id }
  },
})
