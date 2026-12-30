import type { GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'
import { isAdmin } from '@/access/attendance'

const color = (value: unknown) => !value || typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) || 'Enter a six-digit hex color.'

export const AcademyBranding: GlobalConfig = {
  slug: 'academy-branding',
  label: 'Academy Branding',
  admin: { group: 'Academy Admin' },
  access: { read: () => true, update: isAdmin },
  hooks: { afterChange: [({ doc, context }) => {
    if (!context.disableRevalidate) {
      try { revalidateTag('global_academy-branding', { expire: 0 }) } catch { /* CLI seed */ }
    }
    return doc
  }] },
  fields: [
    {name:'offlineMonthly',type:'number',min:1,defaultValue:700,label:'In-person monthly fee (INR)'},
    {name:'onlineMonthly',type:'text',defaultValue:'₹2,000–₹7,000',label:'Online monthly range (INR)',maxLength:32},
    {name:'coaches',type:'array',admin:{description:'Leave empty for the original coaching team. Adding rows replaces the entire list.'},fields:[
      {name:'name',type:'text',required:true},{name:'position',type:'text',required:true},
      {name:'bio',type:'textarea',required:true},{name:'portrait',type:'upload',relationTo:'media',required:true},
    ]},
    { name: 'displayName', type: 'text', maxLength: 80 },
    { name: 'logo', type: 'upload', relationTo: 'media', maxDepth: 1 },
    { name: 'darkAccent', type: 'text', maxLength: 7, validate: color },
    { name: 'lightAccent', type: 'text', maxLength: 7, validate: color },
    {
      name: 'canonicalHost', type: 'text', maxLength: 253,
      admin: { description: 'A verified hostname already routed to this deployment.' },
      validate: (value: unknown) => !value || typeof value === 'string' &&
        /^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(value) &&
        (process.env.ACADEMY_VERIFIED_HOSTS ?? '').split(',').map((host) => host.trim()).includes(value) ||
        'Use a verified hostname configured by the deployment administrator.',
    },
  ],
}
