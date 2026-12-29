import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('..', import.meta.url))
const localDBDemo = process.argv.includes('--localdb')
const port = localDBDemo ? 3106 : 3105
const seedOnly = process.argv.includes('--seed-only')
const serveOnly = process.argv.includes('--serve-only')
if (seedOnly && serveOnly) throw new Error('Choose either --seed-only or --serve-only.')

const env = {
  ...process.env,
  NODE_ENV: 'development',
  DATABASE_URL: localDBDemo
    ? 'mongodb://127.0.0.1:27019/chess_qa_localdb?replicaSet=localdbqa'
    : 'mongodb://127.0.0.1:27017/chess_qa_client_demo',
  QA_CLIENT_DIST_DIR: localDBDemo ? '.next/client-localdb' : '.next/client-demo',
  NEXT_PUBLIC_SERVER_URL: `http://localhost:${port}`,
  PAYLOAD_SECRET: 'loopback-client-demo-session-key',
  PREVIEW_SECRET: 'loopback-client-demo-preview-key',
  QA_CLIENT_DEMO: '1',
  NEXT_PUBLIC_CLIENT_DEMO: '1',
  QA_DISPOSABLE_DATA: '1',
  QA_MAIL_CAPTURE: '1',
  QA_OFFLINE_AI: '1',
  QA_LOCAL_AI: '',
  QA_HOSTED_STRIPE: '',
  QA_EXTENDED_ACADEMY: '',
  S3_BUCKET: '',
  S3_PUBLIC_URL: '',
  R2_PUBLIC_URL: '',
  RESEND_API_KEY: '',
  RAZORPAY_KEY_ID: '',
  RAZORPAY_KEY_SECRET: '',
  NEXT_PUBLIC_RAZORPAY_KEY_ID: '',
  RAZORPAY_WEBHOOK_SECRET: '',
  STRIPE_SECRET_KEY: '',
  STRIPE_WEBHOOK_SECRET: '',
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: '',
  CLASSROOM_VIDEO_ORIGIN: '',
  OPENAI_API_KEY: '',
  GEMINI_API_KEY: '',
  GROQ_API_KEY: '',
  ANTHROPIC_API_KEY: '',
  OPENROUTER_API_KEY: '',
}

async function run(args) {
  const seedEnv = localDBDemo && args[0] === 'tsx'
    ? { ...env, DATABASE_URL: 'mongodb://127.0.0.1:27019/chess_qa_localdb?directConnection=true' }
    : env
  const child = spawn(process.execPath, [process.env.npm_execpath, 'exec', ...args], { cwd, env: seedEnv, stdio: 'inherit' })
  const [code, signal] = await once(child, 'exit')
  if (code !== 0 && signal !== 'SIGINT') throw new Error(`Demo command ended with ${signal ?? code}.`)
}

if (!seedOnly) {
  const probe = createServer()
  probe.listen(port, 'localhost')
  await once(probe, 'listening')
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()))
}
if (!serveOnly) {
  await run(['tsx', 'scripts/seed-client-demo.ts'])
}
if (!seedOnly) {
  await run(['next', 'dev', '--turbopack', '--hostname', 'localhost', '--port', String(port)])
}
