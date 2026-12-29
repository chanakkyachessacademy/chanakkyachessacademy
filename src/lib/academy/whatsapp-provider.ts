import { createHash } from 'node:crypto'
import { feeTemplateBody, normalizeWhatsAppNumber } from './whatsapp-fee-format'

type Template = { templateName: string; templateLanguage: string }
type SendResult =
  | { status: 'accepted' | 'simulated'; messageId: string }
  | { status: 'failed' | 'uncertain'; detail: string; retryAfterMs?: number }

export function whatsAppEnvironment() {
  const simulation = process.env.QA_CLIENT_DEMO === '1' ||
    (process.env.QA_DISPOSABLE_DATA === '1' && process.env.QA_WHATSAPP_SIMULATION === '1')
  const { WHATSAPP_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: sender, WHATSAPP_BUSINESS_ACCOUNT_ID: account,
    WHATSAPP_APP_SECRET: appSecret, WHATSAPP_WEBHOOK_VERIFY_TOKEN: webhookToken } = process.env
  const version = process.env.WHATSAPP_GRAPH_VERSION || 'v26.0'
  if (simulation) return { mode: 'simulation', staffNumber: '+12025550123' } as const
  if (!token || !sender || !account || !appSecret || !webhookToken ||
      !/^\d+$/.test(sender) || !/^\d+$/.test(account) || !/^v\d+\.\d+$/.test(version)) return null
  return { mode: 'live', token, sender, account, appSecret, webhookToken, version,
    staffNumber: normalizeWhatsAppNumber(process.env.WHATSAPP_TEST_NUMBER) } as const
}

type Environment = NonNullable<ReturnType<typeof whatsAppEnvironment>>
type LiveEnvironment = Extract<Environment, { mode: 'live' }>

export function whatsappConfigurationKey(env: Environment, template: Template) {
  const identity = env.mode === 'live' ? [env.sender, env.account, env.version, env.staffNumber] : []
  return createHash('sha256').update(JSON.stringify([env.mode, template.templateName, template.templateLanguage, ...identity])).digest('hex')
}

function graph(env: LiveEnvironment, path: string, init?: RequestInit) {
  return fetch(`https://graph.facebook.com/${env.version}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.token}`, 'Content-Type': 'application/json' },
    cache: 'no-store', signal: AbortSignal.timeout(4500), redirect: 'error',
  })
}

export async function checkWhatsAppConnection(env: Environment, template: Template) {
  if (env.mode === 'simulation') return 'Simulation is ready.'
  const query = new URLSearchParams({ name: template.templateName, fields: 'name,language,status,category,parameter_format,components', limit: '100' })
  try {
    const [phones, templates] = await Promise.all([
      graph(env, `${env.account}/phone_numbers?fields=id&limit=100`),
      graph(env, `${env.account}/message_templates?${query}`),
    ])
    if (!phones.ok || !templates.ok) return 'Meta rejected the connection. Check the server credentials and permissions.'
    const senderData: { data?: Array<{ id?: string }> } = await phones.json()
    if (!senderData.data?.some(({ id }) => id === env.sender)) return 'The sender was not found on this WhatsApp Business account.'
    const templateData: { data?: Array<{ name: string; language: string; status: string; category: string; parameter_format?: string;
      components?: Array<{ type: string; text?: string }> }> } = await templates.json()
    const selected = templateData.data?.find(({ name, language }) => name === template.templateName && language === template.templateLanguage)
    if (selected?.status !== 'APPROVED' || selected.category !== 'UTILITY') return 'Choose an approved utility template in the selected language.'
    if (selected.parameter_format === 'NAMED' || selected.components?.length !== 1 ||
        selected.components[0].type !== 'BODY' || selected.components[0].text?.trim() !== feeTemplateBody) {
      return 'The approved template must match the body shown in setup and use five positional variables.'
    }
    return 'Connected. The sender and approved template are ready.'
  } catch {
    return 'Could not reach Meta. Try checking the connection again.'
  }
}

export async function sendWhatsAppTemplate(env: Environment, template: Template, number: string, values: string[], logId: string): Promise<SendResult> {
  if (env.mode === 'simulation') return { status: 'simulated', messageId: `simulation-${logId}` }
  try {
    const response = await graph(env, `${env.sender}/messages`, { method: 'POST', body: JSON.stringify({
      messaging_product: 'whatsapp', to: number.slice(1), type: 'template', biz_opaque_callback_data: logId,
      template: { name: template.templateName, language: { code: template.templateLanguage },
        components: [{ type: 'body', parameters: values.map(text => ({ type: 'text', text })) }] },
    }) })
    const result: { messages?: Array<{ id?: string }>; error?: { code?: number } } = await response.json().catch(() => ({}))
    const messageId = result.messages?.[0]?.id
    if (response.ok && messageId) return { status: 'accepted', messageId }
    if (response.ok || response.status >= 500) return { status: 'uncertain', detail: 'Meta acceptance could not be confirmed. This message will not be retried.' }
    const code = result.error?.code
    const temporary = response.status === 429 || (typeof code === 'number' && [4, 17, 32, 613, 130429, 131056, 133016].includes(code))
    const retryHeader = response.headers.get('retry-after')
    const delay = retryHeader ? (/^\d+$/.test(retryHeader) ? Number(retryHeader) * 1000 : Date.parse(retryHeader) - Date.now()) : 1000
    return { status: 'failed', detail: `Meta rejected the message (${typeof code === 'number' ? code : response.status}).`,
      retryAfterMs: temporary ? Math.max(1000, Number.isFinite(delay) ? delay : 1000) : undefined }
  } catch {
    return { status: 'uncertain', detail: 'No confirmation was received from Meta. This message will not be retried.' }
  }
}
