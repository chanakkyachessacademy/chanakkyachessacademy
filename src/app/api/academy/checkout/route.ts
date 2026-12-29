import { getPortal } from '@/lib/portal'
import Stripe from 'stripe'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { stripeCredentials } from '@/lib/payment-gateways'
import { AcademyCheckoutError, applyAcademyCheckout, prepareAcademyOrder } from '@/lib/academy/checkout'
import { checkRateLimit } from '@/lib/rate-limit'

export async function POST(request: Request) {
  const origin = new URL(request.url).origin
  if (request.headers.get('origin') !== origin) return Response.json({ error: 'Request denied.' }, { status: 403 })
  const buyer = await getCurrentUser()
  if (!buyer) return Response.json({ error: 'Sign in to continue.' }, { status: 401 })
  if (getPortal(buyer) !== 'student') return Response.json({ error: 'A student account is required.' }, { status: 403 })
  if (!checkRateLimit('academy-checkout:' + buyer.id, { maxRequests: 10, windowMs: 60_000 }).success) {
    return Response.json({ error: 'Try again in a minute.' }, { status: 429 })
  }
  const body = await request.json().catch(() => null)
  if (!body || (body.kind !== 'fee' && body.kind !== 'tournament') || typeof body.id !== 'string' || !/^[a-f0-9]{24}$/.test(body.id)) {
    return Response.json({ error: 'Select an academy fee or tournament.' }, { status: 400 })
  }
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'payment-settings', depth: 0 })
  const { key, webhookSecret } = stripeCredentials(settings)
  if (settings.enableStripe === false || !key || !webhookSecret) {
    return Response.json({ error: 'Academy checkout is unavailable.' }, { status: 503 })
  }
  const stripe = new Stripe(key)
  try {
    let prepared = await prepareAcademyOrder(payload, buyer, body.kind, body.id)
    const existingOrder = prepared.order
    if (existingOrder.sessionId) {
      const existing = await stripe.checkout.sessions.retrieve(existingOrder.sessionId)
      if (existing.status === 'open' && existing.url) return Response.json({ url: existing.url })
      if (existing.status !== 'expired') throw new AcademyCheckoutError('Payment is being reconciled.', 409)
      await applyAcademyCheckout(payload, existing, true)
      prepared = await prepareAcademyOrder(payload, buyer, body.kind, body.id)
    }
    const { order, returnPath } = prepared
    const session = await stripe.checkout.sessions.create({
      mode: 'payment', allowed_payment_method_types: ['card'], adaptive_pricing: { enabled: false },
      customer_email: buyer.email,
      line_items: [{ price_data: { currency: order.currency, unit_amount: order.amountMinor,
        product_data: { name: order.title } }, quantity: 1 }],
      metadata: { flow: 'academy-fee-tournament-v1', academyOrder: order.id, buyerId: buyer.id },
      success_url: origin + returnPath + '?payment=processing',
      cancel_url: origin + returnPath + '?payment=cancelled',
    }, { idempotencyKey: 'academy-order/' + order.id })
    if (!session.url) throw new Error('Stripe did not return a checkout URL')
    await payload.db.collections['academy-checkout-orders'].updateOne({ _id: order.id, state: 'pending' }, { $set: { sessionId: session.id } })
    return Response.json({ url: session.url })
  } catch (error) {
    if (error instanceof AcademyCheckoutError) return Response.json({ error: error.message }, { status: error.status })
    console.error('Academy checkout failed', error instanceof Error ? error.name : 'Unexpected error')
    return Response.json({ error: 'Could not open checkout. Try again or contact the academy.' }, { status: 502 })
  }
}
