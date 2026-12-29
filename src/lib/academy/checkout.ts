import { createHash, randomBytes } from 'node:crypto'
import type Stripe from 'stripe'
import type { Payload } from 'payload'
import type { AcademyCheckoutOrder, Tournament, User } from '@/payload-types'

type Kind = 'fee' | 'tournament'
type Hold = { order: string; buyer: string }

export const tournamentHolds = (event: Pick<Tournament, 'checkoutHolds'>) => (Array.isArray(event.checkoutHolds) ? event.checkoutHolds : []) as Hold[]
const relationship = (value: string | { id: string }) => typeof value === 'string' ? value : value.id
const versionAfter = (stamp: string) => new Date(Math.max(Date.now(), Date.parse(stamp) + 1)).toISOString()
export const academyPaymentId = (orderId: string) =>
  createHash('sha256').update('academy/' + orderId).digest('hex').slice(0, 24)

export class AcademyCheckoutError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

async function updateEvent(payload: Payload, id: string, operation: (event: Tournament) => Record<string, unknown> | null) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const event = await payload.findByID({ collection: 'tournaments', id, depth: 0, disableErrors: true })
    if (!event) throw new AcademyCheckoutError('Tournament unavailable.', 404)
    const data = operation(event)
    if (!data) return
    const saved = await payload.db.updateOne({
      collection: 'tournaments', where: { id: { equals: id }, updatedAt: { equals: event.updatedAt } },
      data: { ...data, updatedAt: versionAfter(event.updatedAt) },
    })
    if (saved) return
  }
  throw new AcademyCheckoutError('The tournament roster changed. Try again.', 409)
}

export async function prepareAcademyOrder(payload: Payload, buyer: User, kind: Kind, target: string) {
  const buyerId = buyer.id
  let item
  if (kind === 'fee') {
    const fee = await payload.findByID({ collection: 'academy-fees', id: target, user: buyer, overrideAccess: false, depth: 0, disableErrors: true })
    if (!fee || relationship(fee.student) !== buyerId || fee.status !== 'outstanding') throw new AcademyCheckoutError('This fee is unavailable.', 404)
    item = { title: fee.title, amountMinor: Math.round(fee.amount * 100), currency: fee.currency.toLowerCase() as 'inr' | 'usd', returnPath: '/dashboard/fees' }
  } else {
    const event = await payload.findByID({ collection: 'tournaments', id: target, depth: 0, disableErrors: true })
    const amountMinor = Math.round((event?.entryFee ?? 0) * 100)
    if (!event || event.category !== 'student_tournament' || amountMinor <= 0 || !buyer.name?.trim()) {
      throw new AcademyCheckoutError('Paid registration is unavailable.', 404)
    }
    item = { title: event.name, amountMinor, currency: 'inr' as const, returnPath: '/tournaments/' + event.slug }
  }
  const activeKey = `${kind}:${target}:${buyerId}`
  const { docs: [existing] } = await payload.find({
    collection: 'academy-checkout-orders', depth: 0, limit: 1, where: { activeKey: { equals: activeKey } },
  })
  let order = existing
  if (!order) {
    try {
      order = await payload.create({ collection: 'academy-checkout-orders', data: {
        buyer: buyerId, target, kind, state: 'pending', activeKey, title: item.title, amountMinor: item.amountMinor,
        currency: item.currency, participantName: buyer.name?.trim().slice(0, 120),
      } })
    } catch (error) {
      const { docs: [winner] } = await payload.find({
        collection: 'academy-checkout-orders', depth: 0, limit: 1, where: { activeKey: { equals: activeKey } },
      })
      if (!winner) throw error
      order = winner
    }
  }
  // Advance the fee version after claiming the order so a concurrent manual settlement loses its compare-and-set.
  if (kind === 'fee') {
    const claimed = await payload.db.collections['academy-fees'].updateOne(
      { _id: target, student: buyerId, status: 'outstanding', amount: item.amountMinor / 100, currency: item.currency.toUpperCase() },
      { $currentDate: { updatedAt: true } }, { timestamps: false },
    )
    if (!claimed.matchedCount) throw new AcademyCheckoutError('This fee is unavailable.', 409)
  }
  if (order.state === 'paid' && kind === 'tournament') throw new AcademyCheckoutError('You are already registered.', 409)
  if (order.state !== 'pending' || order.amountMinor !== item.amountMinor || order.currency !== item.currency) {
    throw new AcademyCheckoutError('This order requires academy reconciliation.', 409)
  }
  if (kind === 'tournament') {
    await updateEvent(payload, target, (event) => {
      const holds = tournamentHolds(event)
      const players = event.players ?? []
      if (holds.some((hold) => hold.order === order.id && hold.buyer === buyerId)) return null
      if (event.category !== 'student_tournament' || !event.registrationOpen || event.rounds?.length ||
          (Array.isArray(event.competitionRounds) && event.competitionRounds.length) ||
          Math.round((event.entryFee ?? 0) * 100) !== order.amountMinor || players.some((p) => p.userRef === buyerId)) {
        throw new AcademyCheckoutError('Paid registration is closed or already complete.', 409)
      }
      if (event.maxParticipants != null && players.length + holds.length >= event.maxParticipants) {
        throw new AcademyCheckoutError('All remaining tournament seats are held or registered.', 409)
      }
      return { checkoutHolds: [...holds, { order: order.id, buyer: buyerId }] }
    })
  }
  return { order, returnPath: item.returnPath }
}

type Session = Pick<Stripe.Checkout.Session, 'id' | 'metadata' | 'currency' | 'amount_total' | 'payment_status' | 'payment_intent' | 'mode'>

export async function applyAcademyCheckout(payload: Payload, session: Session, expired = false) {
  const id = session.metadata?.academyOrder
  if (!id || !/^[a-f0-9]{24}$/.test(id)) throw new Error('Invalid academy checkout reference')
  const order = await payload.findByID({ collection: 'academy-checkout-orders', id, depth: 0 })
  if ((order.sessionId && order.sessionId !== session.id) || relationship(order.buyer) !== session.metadata?.buyerId || session.mode !== 'payment') {
    throw new Error('Checkout does not match the server order')
  }
  if (order.state === 'paid') return
  if (!order.sessionId) {
    // A verified webhook can arrive after Stripe created the checkout but before the app recorded its ID.
    if (session.currency !== order.currency || session.amount_total !== order.amountMinor) throw new Error('Checkout amount does not match')
    const bound = await payload.db.collections['academy-checkout-orders'].updateOne({
      _id: id, state: 'pending', sessionId: { $in: [null, session.id] },
    }, { $set: { sessionId: session.id } })
    if (!bound.matchedCount) throw new Error('Checkout already linked to a different session')
  }
  if (expired) {
    if (session.payment_status !== 'unpaid') throw new Error('Paid order cannot be released')
    if (order.kind === 'tournament') await releaseTournamentSeat(payload, order)
    await payload.db.collections['academy-checkout-orders'].updateOne({ _id: id, state: 'pending' },
      { $set: { state: 'expired', activeKey: 'expired:' + id } })
    return
  }
  const paymentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id
  if (order.state !== 'pending' || session.payment_status !== 'paid' || !paymentId ||
      session.currency !== order.currency || session.amount_total !== order.amountMinor) throw new Error('Academy payment verification failed')
  const buyer = relationship(order.buyer)
  if (order.kind === 'fee') {
    const model = payload.db.collections['academy-fees']
    const saved = await model.updateOne({ _id: order.target, student: buyer, status: 'outstanding',
      amount: order.amountMinor / 100, currency: order.currency.toUpperCase() },
    { $set: { status: 'paid', settledOrder: id } })
    if (!saved.matchedCount && !await model.exists({ _id: order.target, settledOrder: id })) throw new Error('The fee changed after checkout')
  } else {
    await updateEvent(payload, order.target, (event) => {
      const players = event.players ?? []
      if (players.some((player) => player.userRef === buyer)) return null
      const holds = tournamentHolds(event)
      if (!holds.some((hold) => hold.order === id && hold.buyer === buyer)) throw new Error('The paid seat has no reservation')
      return { checkoutHolds: holds.filter((hold) => hold.order !== id),
        players: [...players, { id: randomBytes(12).toString('hex'), playerName: order.participantName, userRef: buyer, score: 0 }] }
    })
  }
  const ledgerId = academyPaymentId(id)
  await payload.db.collections.payments.updateOne({ _id: ledgerId }, {
    $setOnInsert: { user: buyer, gateway: 'stripe', amount: order.amountMinor / 100, currency: order.currency.toUpperCase(),
      bookingType: order.kind === 'fee' ? 'academy_fee' : 'tournament_entry', billingCycle: 'one_time',
      status: 'successful', orderId: session.id, paymentId, planName: order.title },
  }, { upsert: true })
  await payload.db.collections['academy-checkout-orders'].updateOne({ _id: id }, { $set: { state: 'paid' } })
}

async function releaseTournamentSeat(payload: Payload, order: AcademyCheckoutOrder) {
  await updateEvent(payload, order.target, (event) => {
    const holds = tournamentHolds(event)
    return holds.some((hold) => hold.order === order.id)
      ? { checkoutHolds: holds.filter((hold) => hold.order !== order.id) } : null
  })
}
