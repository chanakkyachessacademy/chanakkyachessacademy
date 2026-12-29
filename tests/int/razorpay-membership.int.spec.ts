// @vitest-environment node
import { createHash, randomUUID } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import path from 'node:path'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { fulfillRazorpayMembership } from '@/lib/razorpay-membership'

let payload: Payload
beforeAll(async () => { payload = await getPayload({config}) }, 60000)
afterEach(() => vi.unstubAllEnvs())

describe('verified Razorpay membership fulfillment', () => {
  for (const mode of ['repeat','concurrent','interrupted'] as const) {
    it('produces one ledger entry, grant, notification and receipt on ' + mode + ' delivery', async () => {
      vi.stubEnv('RESEND_API_KEY','')
      vi.stubEnv('NODE_ENV','development')
      vi.stubEnv('QA_MAIL_CAPTURE','1')
      const tag = randomUUID().replaceAll('-','')
      const user = await payload.create({collection:'users',data:{
        email:tag+'@example.invalid',name:'QA buyer',roles:['user'],password:randomUUID(),
      }})
      const capture = {userId:user.id, paymentId:'pay_'+tag, orderId:'order_'+tag,
        planId:'intermediate',cycle:'monthly' as const,createdAtSeconds:1796515200,paise:19900}
      const key = createHash('sha256').update('razorpay-membership/'+capture.paymentId).digest('hex').slice(0,24)
      const receipt = path.resolve('test-results/chess-walkthrough/mail/receipt-'+key+'.json')
      const deliver = () => fulfillRazorpayMembership(payload,capture)
      try {
        if(mode==='concurrent') await Promise.all([deliver(),deliver(),deliver()])
        if(mode==='interrupted'){
          vi.stubEnv('QA_MAIL_CAPTURE','0')
          await expect(deliver()).rejects.toThrow('unconfigured')
          vi.stubEnv('QA_MAIL_CAPTURE','1')
        }
        await deliver()
        const first = await readFile(receipt,'utf8')
        await deliver()
        expect(await readFile(receipt,'utf8')).toBe(first)
        expect(JSON.parse(first).to).toBe(user.email)
        expect((await payload.find({collection:'payments',where:{paymentId:{equals:capture.paymentId}}})).totalDocs).toBe(1)
        expect((await payload.find({collection:'notifications',where:{user:{equals:user.id}}})).totalDocs).toBe(1)
        const buyer=await payload.findByID({collection:'users',id:user.id})
        const expires=new Date(capture.createdAtSeconds*1000)
        expires.setUTCMonth(expires.getUTCMonth()+1)
        expect(buyer).toMatchObject({isPremium:true,plan:'intermediate',razorpayPaymentId:capture.paymentId,subscriptionExpiresAt:expires.toISOString()})
      } finally {
        await unlink(receipt).catch(() => {})
        await payload.delete({collection:'notifications',where:{user:{equals:user.id}}})
        await payload.delete({collection:'payments',where:{paymentId:{equals:capture.paymentId}}})
        await payload.delete({collection:'users',id:user.id})
      }
    },60000)
  }
})
