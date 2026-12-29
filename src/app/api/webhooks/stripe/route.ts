import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getPayload } from 'payload'
import config from '@payload-config'
import { stripeCredentials } from '@/lib/payment-gateways'
import { fulfillStripeCheckout } from '@/lib/stripe-fulfillment'
import { applyAcademyCheckout } from '@/lib/academy/checkout'
import { revalidatePath } from 'next/cache'

export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature')
  if (!signature) return NextResponse.json({ error: 'Signature required' }, { status: 400 })

  try {
    const payload = await getPayload({ config })
    const settings = await payload.findGlobal({ slug: 'payment-settings', depth: 0 })
    const { key, webhookSecret } = stripeCredentials(settings)
    if (!key || !webhookSecret) return NextResponse.json({ error: 'Webhook unavailable' }, { status: 503 })
    const stripe = new Stripe(key)
    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(await req.text(), signature, webhookSecret)
    } catch {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }
    if (event.livemode !== /^(sk|rk)_live_/.test(key)) {
      return NextResponse.json({ error: 'Unexpected payment mode' }, { status: 400 })
    }
    // Disabling new checkouts leaves existing paid orders eligible for fulfillment.
    if (event.type === 'checkout.session.completed' && event.data.object.payment_status === 'paid' &&
        event.data.object.metadata?.flow === 'academy-checkout-v1') {
      await fulfillStripeCheckout(payload, event.data.object, event.created)
    }
    if ((event.type === 'checkout.session.expired' ||
      ((event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') &&
        event.data.object.payment_status === 'paid')) &&
      event.data.object.metadata?.flow === 'academy-fee-tournament-v1') {
      await applyAcademyCheckout(payload, event.data.object, event.type === 'checkout.session.expired')
      revalidatePath('/tournaments/[slug]', 'page')
    }
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Stripe webhook fulfillment failed', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json({ error: 'Payment is pending reconciliation' }, { status: 500 })
  }
}
