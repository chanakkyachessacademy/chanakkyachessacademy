import { getPortal } from '@/lib/portal'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'User must be authenticated' }, { status: 401 })
    }

    if (getPortal(user) !== 'student') return NextResponse.json({ error: 'A student account is required.' }, { status: 403 })

    const {
      amount,
      currency = 'INR',
      planName,
      bookingType = 'subscription',
      billingCycle = 'yearly',
    } = await req.json()

    const payload = await getPayload({ config: configPromise })

    const settings = await payload.findGlobal({ slug: 'payment-settings', depth: 0 })
    if (settings.enableBankTransfer === false) {
      return NextResponse.json({ error: 'Bank transfer is unavailable' }, { status: 503 })
    }
    const refId = `BT-${Date.now().toString().slice(-8)}`

    const payment = await payload.create({
      collection: 'payments',
      data: {
        user: user.id,
        amount: Number(amount) || 0,
        currency: currency.toUpperCase() as 'INR' | 'USD',
        status: 'pending',
        gateway: 'bank_transfer',
        bookingType,
        planName: planName || 'Academy Membership',
        billingCycle: billingCycle || 'one_time',
        orderId: refId,
        notes: `Pending verification: Direct Bank / UPI transfer submitted by ${user.name || user.email} via WhatsApp`,
      },
      overrideAccess: true,
    })

    return NextResponse.json({
      success: true,
      refId,
      paymentId: payment.id,
    })
  } catch (error: any) {
    console.error('Error logging bank transfer payment:', error)
    return NextResponse.json({ error: 'Failed to record bank transfer request' }, { status: 500 })
  }
}
