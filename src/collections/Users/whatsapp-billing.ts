import { APIError, type CollectionBeforeChangeHook, type Field } from 'payload'
import { isAdminField } from '@/access/user-access'
import { normalizeWhatsAppNumber } from '@/lib/academy/whatsapp-fee-format'

export const whatsappBilling: Field = {
  name: 'whatsappBilling',
  label: 'WhatsApp billing contact',
  type: 'group',
  access: { read: isAdminField, create: isAdminField, update: isAdminField },
  admin: { description: 'For academy fee reminders. For minors, use a parent or guardian’s number. Save a changed number before recording fresh consent.' },
  fields: [
    { name: 'number', label: 'WhatsApp number with country code', type: 'text', maxLength: 32, index: true,
      validate: (value: unknown) => !value || Boolean(normalizeWhatsAppNumber(value)) || 'Enter a number with its country code, for example +919876543210.' },
    { name: 'recipient', label: 'Number belongs to', type: 'select', options: [
      { value: 'adultStudent', label: 'Adult student' }, { value: 'guardian', label: 'Parent or guardian' },
    ] },
    { name: 'optedIn', label: 'Contact agreed to WhatsApp fee reminders', type: 'checkbox', defaultValue: false },
    { name: 'consentSource', label: 'How consent was obtained', type: 'select', options: [
      { value: 'written', label: 'Written or online form' }, { value: 'verbal', label: 'Verbal confirmation' },
      { value: 'whatsapp', label: 'WhatsApp conversation' },
    ] },
    { name: 'consentedAt', label: 'Consent recorded at', type: 'date', admin: { readOnly: true } },
  ],
}

export const saveWhatsAppBillingConsent: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (!data.whatsappBilling || typeof data.whatsappBilling !== 'object') return data
  if (!req.user?.roles?.includes('admin')) {
    return { ...data, whatsappBilling: originalDoc?.whatsappBilling ?? {} }
  }

  const previous = originalDoc?.whatsappBilling
  const contact = { ...previous, ...data.whatsappBilling }
  const number = normalizeWhatsAppNumber(contact.number)
  if (contact.number && !number) throw new APIError('Enter a WhatsApp number with its country code.', 400)
  const changed = Boolean(previous?.number) &&
    (previous.number !== number || previous.recipient !== contact.recipient)
  if (changed || !contact.optedIn) {
    return { ...data, whatsappBilling: { ...contact, number, optedIn: false, consentedAt: null, consentSource: null } }
  }
  if (!number || !contact.recipient || !contact.consentSource) {
    throw new APIError('Enter a WhatsApp number, its owner, and how they consented before enabling reminders.', 400)
  }
  const consentedAt = previous?.optedIn && previous.consentSource === contact.consentSource
    ? previous.consentedAt ?? new Date().toISOString() : new Date().toISOString()
  return { ...data, whatsappBilling: { ...contact, number, consentedAt } }
}
