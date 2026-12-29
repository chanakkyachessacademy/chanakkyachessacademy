export const feeReminderStages = [
  { id: 'beforeDue', days: -3, label: '3 days before' },
  { id: 'onDue', days: 0, label: 'On the due date' },
  { id: 'afterDue', days: 3, label: '3 days overdue' },
] as const

export type FeeReminderStage = (typeof feeReminderStages)[number]['id']

export const feeTemplateBody = 'This is a fee reminder from {{1}} for {{2}}. The amount for {{3}} is {{4}}, with a due date of {{5}}. Contact the academy with any questions. Reply STOP to stop WhatsApp fee reminders.'
export const feeTemplateSample = ['Your Chess Academy', 'Sample Student', 'January academy fee', 'INR 1,500.00', '20 January 2027']

export function normalizeWhatsAppNumber(input: unknown) {
  if (typeof input !== 'string' || !/^\+[1-9][\d ().-]+$/.test(input.trim())) return null
  const number = input.trim().replace(/[ ().-]/g, '')
  return /^\+[1-9]\d{7,14}$/.test(number) ? number : null
}

export function renderFeeTemplate(values: string[]) {
  return feeTemplateBody.replace(/\{\{(\d)\}\}/g, (_, index: string) => values[Number(index) - 1])
}

export function maskWhatsAppNumber(number: string) {
  return `•••• ${number.slice(-4)}`
}
