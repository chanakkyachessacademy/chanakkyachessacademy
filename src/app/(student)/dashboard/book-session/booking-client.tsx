'use client'

import { DraftNotice, useDeviceDraft } from '@/components/auth/device-draft'

import React, { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  Clock,
  Video,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  User,
  Zap,
  Loader2,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { SessionPricing } from '@/lib/plans'
import { academyConfig } from '@/config/academy.config'
import { PaymentCheckoutModal } from '@/components/payment/payment-checkout-modal'
import { bookingDay, privateSlotStarts, type PrivateAvailability } from '@/lib/academy/private-slots'

interface Coach {
  id: string
  name: string
}

interface BookingClientProps {
  demo: boolean
  busy: { coach: string | null; start: number; duration: number }[]
  paymentCancelled?: boolean
  user: any
  coaches: Coach[]
  availabilityList: PrivateAvailability[]
  pricings: SessionPricing[]
}

const slotLabel = (slot: string) => new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
}).format(new Date('2030-01-01T' + slot + ':00+05:30')).toUpperCase()

const CHESS_TOPICS = [
  {
    id: 'personalized',
    title: 'Personalized Coaching (Any Topic)',
    desc: 'Custom tailored curriculum addressing your specific weaknesses and rating goals.',
    badge: 'Flexible',
  },
  {
    id: 'opening_prep',
    title: 'Opening Repertoire & Prep',
    desc: 'Build or sharpen your White/Black repertoire, tactical traps, and pawn structures.',
  },
  {
    id: 'middlegame_strategy',
    title: 'Middlegame Strategy & Planning',
    desc: 'Positional evaluation, weak squares, prophylactic thinking, and plan formulation.',
  },
  {
    id: 'tactics_calculation',
    title: 'Tactics & Calculation Practice',
    desc: 'Candidate move calculation, visualization drills, and blunder elimination.',
  },
  {
    id: 'endgame_technique',
    title: 'Endgame Mastery & Technique',
    desc: 'Essential rook endgames, king opposition, piece coordination, and conversion.',
  },
  {
    id: 'tournament_prep',
    title: 'Tournament & Match Preparation',
    desc: 'FIDE tournament prep, time management, psychology, and opponent scouting.',
  },
  {
    id: 'game_analysis',
    title: 'Game Analysis & Blunder Review',
    desc: 'Review your recent classical, rapid or blitz games with your coach.',
  },
  {
    id: 'general',
    title: 'General Assessment & Study Plan',
    desc: 'Diagnose your strengths & blind spots with a personalized weekly study roadmap.',
  },
]

export function BookingClient({
  demo, busy,
  paymentCancelled,
  user,
  coaches,
  availabilityList,
  pricings,
}: BookingClientProps) {
  const router = useRouter()

  // Selected coach (default to first coach)
  const [selectedCoachId, setSelectedCoachId] = useState<string>(
    coaches[0]?.id || ''
  )
  const coachName = coaches.find(({ id }) => id === selectedCoachId)?.name || 'No availability'

  // Selected session package
  const [selectedPricingId, setSelectedPricingId] = useState<string>(
    pricings.find((p) => p.popular)?.id || pricings[0]?.id
  )

  // Selected chess topic
  const [selectedTopic, setSelectedTopic] = useState<string>(CHESS_TOPICS[0].title)

  // Selected date (YYYY-MM-DD)
  const [firstDay] = useState(() => bookingDay(new Date()))
  const [selectedDate, setSelectedDate] = useState(() => bookingDay(new Date(Date.now() + 86400_000)))
  const [selectedSlot, setSelectedSlot] = useState('')
  const [selectionError, setSelectionError] = useState('')
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)

  // Form details
  const [studentGoals, setStudentGoals] = useState('')
  const [pgnForReview, setPgnForReview] = useState('')
  const [showPgnInput, setShowPgnInput] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const bookingDraft = useDeviceDraft('booking-goals', (draft: { goals: string; pgn: string }) => {
    setStudentGoals(draft.goals)
    setPgnForReview(draft.pgn)
    if (draft.pgn) setShowPgnInput(true)
  })

  // Selected pricing item
  const activePricing = useMemo(() => {
    return pricings.find((p) => p.id === selectedPricingId) || pricings[0]
  }, [pricings, selectedPricingId])

  // Generate next 14 bookable dates
  const availableDates = useMemo(() => {
    const dates = []
    const start = Date.parse(firstDay + 'T12:00:00+05:30')
    for (let i = 1; i <= 14; i++) {
      const d = new Date(start + i * 86400_000)
      const dateStr = bookingDay(d)
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'Asia/Kolkata' })
      const dayNum = Number(dateStr.slice(-2))
      const monthName = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'Asia/Kolkata' })
      dates.push({ dateStr, dayName, dayNum, monthName, fullDate: d })
    }
    return dates
  }, [firstDay])

  // Calculate slots for the selected date
  const availableSlots = privateSlotStarts(availabilityList, selectedCoachId, selectedDate, activePricing.durationMins)
    .filter(slot => {
      const start = Date.parse(selectedDate + 'T' + slot + ':00+05:30')
      return !busy.some(row => (!row.coach || row.coach === selectedCoachId) &&
        row.start < start + activePricing.durationMins * 60000 && start < row.start + row.duration * 60000)
    })
  const validSlot = availableSlots.includes(selectedSlot)

  function getBookingData() {
    const istTime = selectedDate + 'T' + selectedSlot + ':00+05:30'
    return {
      coachId: selectedCoachId,
      scheduledAt: new Date(istTime).toISOString(),
      durationMins: activePricing.durationMins,
      sessionType: activePricing.id,
      studentGoals: [selectedTopic, studentGoals.trim()].filter(Boolean).join(' · '),
      pgnForReview,
    }
  }

  async function checkout() {
    if (!demo) return setIsPaymentModalOpen(true)
    setIsSubmitting(true)
    try {
      const result = await fetch('/routes/demo-booking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(getBookingData()),
      })
      const body = await result.json()
      if (!result.ok) {
        setSelectionError(body.error || 'Unable to confirm. Check your dashboard.')
        router.refresh()
        return
      }
      await bookingDraft.clear()
      router.push('/dashboard/book-session/confirmation?sessionId=' + encodeURIComponent(body.sessionId))
    } catch {
      setSelectionError('Could not confirm. Check your dashboard before trying again.')
    } finally { setIsSubmitting(false) }
  }

  // Handle Razorpay Payment & Booking
  const handleCheckout = async (forceDirect = false) => {
    try {
      setIsSubmitting(true)

      // Ensure Razorpay SDK is loaded
      if (typeof window !== 'undefined' && !(window as any).Razorpay) {
        const script = document.createElement('script')
        script.src = 'https://checkout.razorpay.com/v1/checkout.js'
        script.async = true
        document.body.appendChild(script)
        await new Promise((resolve) => {
          script.onload = resolve
          script.onerror = resolve
        })
      }

      // Dispose any lingering Razorpay checkout instance to prevent iframe collision
      if (typeof window !== 'undefined' && (window as any).__activeRzp) {
        try {
          (window as any).__activeRzp.close()
        } catch (e) {
          // ignore
        }
      }

      const bookingPayload = getBookingData()

      // 2. Create Razorpay order
      const orderRes = await fetch('/routes/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: activePricing.price,
          planName: `${activePricing.name} (${selectedTopic})`,
          bookingType: 'session',
          sessionType: activePricing.id,
          bookingData: bookingPayload,
        }),
      })

      const orderData = await orderRes.json()
      if (!orderRes.ok) {
        throw new Error(orderData.error || 'Failed to initiate payment')
      }

      const directCheckoutUrl = `/routes/checkout?orderId=${encodeURIComponent(
        orderData.id
      )}&amount=${encodeURIComponent(
        orderData.amount
      )}&name=${encodeURIComponent(
        academyConfig.name
      )}&description=${encodeURIComponent(
        `${activePricing.name} • ${selectedTopic}`
      )}&prefillName=${encodeURIComponent(
        user.name || ''
      )}&prefillEmail=${encodeURIComponent(
        user.email || ''
      )}&bookingData=${encodeURIComponent(JSON.stringify(bookingPayload))}`

      if (forceDirect) {
        window.location.href = directCheckoutUrl
        return
      }

      // 3. Launch Razorpay modal
      const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
      if (!razorpayKey) {
        // Fallback directly to server checkout
        window.location.href = directCheckoutUrl
        return
      }

      const options = {
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: academyConfig.name,
        description: `${activePricing.name} • ${selectedTopic}`,
        order_id: orderData.id,
        modal: {
          ondismiss: function () {
            setIsSubmitting(false)
            toast.info('Payment window closed.')
          },
          escape: true,
          backdropclose: false,
        },
        retry: {
          enabled: true,
          max_count: 3,
        },
        send_sms_hash: false,
        prefill: {
          name: user.name || '',
          email: user.email || '',
        },
        theme: {
          color: '#eab308', // Academy primary gold
        },
        handler: async function (response: any) {
          try {
            // 4. Verify payment & create session record
            const verifyRes = await fetch('/routes/verify-razorpay-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                bookingData: bookingPayload,
              }),
            })

            const verifyData = await verifyRes.json()
            if (verifyRes.ok && verifyData.success) {
              toast.success('Session confirmed! Redirecting...')
              await bookingDraft.clear()
              router.push(`/dashboard/book-session/confirmation?sessionId=${encodeURIComponent(verifyData.sessionId)}`)
            } else {
              toast.error(verifyData.error || 'Verification failed. Please contact academy support.')
            }
          } catch (err) {
            console.error('Session verify error:', err)
            toast.error('Payment verified but error creating session. Please contact support.')
          } finally {
            setIsSubmitting(false)
          }
        },
      }

      if (typeof (window as any).Razorpay === 'undefined') {
        // If script blocked by adblock or webview, seamlessly redirect to standalone page
        window.location.href = directCheckoutUrl
        return
      }

      const rzp = new (window as any).Razorpay(options)
      ;(window as any).__activeRzp = rzp

      rzp.on('payment.failed', function (resp: any) {
        const errorDesc = resp.error?.description || 'Payment cancelled or failed.'
        if (
          errorDesc.toLowerCase().includes('browser') ||
          errorDesc.toLowerCase().includes('support') ||
          errorDesc.toLowerCase().includes('not supported')
        ) {
          toast.info('Switching to direct checkout window...')
          window.location.href = directCheckoutUrl
          return
        }
        toast.error(errorDesc)
        setIsSubmitting(false)
      })
      rzp.open()
    } catch (err: any) {
      console.error('Checkout error:', err)
      toast.error(err.message || 'Something went wrong during checkout.')
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      {paymentCancelled && (
        <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center text-sm font-medium">
          Checkout cancelled. Your selected options are preserved below.
        </p>
      )}
      {/* Page Header */}
      <div className="space-y-3 border-b border-border/70 pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{demo ? 'Demo booking · No payment collected' : 'Private 1-on-1 coaching'}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Book Your 1-on-1 Chess Class
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Pick your coach, focus topic, and time slot in Indian Standard Time (IST), then join via Google Meet.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-2 text-xs font-medium text-muted-foreground">
          <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-primary">1. Format &amp; Coach</span>
          <span>→</span>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-foreground">2. Topic</span>
          <span>→</span>
          <span className={`rounded-full px-2.5 py-0.5 ${validSlot ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-foreground'}`}>
            3. Date &amp; Time {validSlot ? '✓' : ''}
          </span>
          <span>→</span>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-foreground">4. Goals</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form Steps */}
        <div className="lg:col-span-8 space-y-6">
          {/* STEP 1: Choose Package & Coach */}
          <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-border/60">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground font-bold text-xs">
                1
              </span>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Select Coaching Format &amp; Duration
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  All 1-on-1 sessions are customized for any chess area you wish to study.
                </p>
              </div>
            </div>

            {coaches.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground block">
                  Choose Coach
                </label>
                <div className="flex flex-wrap gap-2">
                  {coaches.map((coach) => {
                    const active = selectedCoachId === coach.id
                    return (
                      <button
                        key={coach.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedCoachId(coach.id)
                          setSelectedSlot('')
                          setSelectionError('')
                        }}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                          active
                            ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/30'
                            : 'border-border/80 bg-background hover:bg-muted text-foreground'
                        }`}
                      >
                        <User className="h-3.5 w-3.5" />
                        {coach.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {pricings.map((pkg) => {
                const isSelected = selectedPricingId === pkg.id
                return (
                  <div
                    key={pkg.id}
                    role="button" tabIndex={0} aria-pressed={isSelected}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click() } }}
                    onClick={() => { setSelectedPricingId(pkg.id); setSelectedSlot(''); setSelectionError('') }}
                    className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex flex-col justify-between ${
                      isSelected
                        ? 'border-primary bg-primary/5 shadow-md shadow-primary/5'
                        : 'border-border/80 hover:border-border hover:bg-muted/30'
                    }`}
                  >
                    {pkg.badge && (
                      <span className="absolute -top-2.5 right-3 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                        {pkg.badge}
                      </span>
                    )}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <h3 className="font-bold text-foreground text-sm">
                          {pkg.name}
                        </h3>
                        <span className="text-xs font-semibold text-muted-foreground font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3 text-primary" />
                          {pkg.durationMins}m
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {pkg.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between">
                      <span className="text-lg font-extrabold text-foreground font-mono">
                        ₹{pkg.price}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* STEP 2: Choose Topic / Chess Area */}
          <section className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-border/60">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground font-bold text-xs">
                2
              </span>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Choose Your Chess Topic / Focus Area
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Choose the skill you want to practise with your coach.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CHESS_TOPICS.map((topic) => {
                const isSelected = selectedTopic === topic.title
                return (
                  <div
                    key={topic.id}
                    role="button" tabIndex={0} aria-pressed={isSelected}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click() } }}
                    onClick={() => setSelectedTopic(topic.title)}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-xs'
                        : 'border-border/70 hover:border-border hover:bg-muted/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <h4 className="font-bold text-xs sm:text-sm text-foreground">
                          {topic.title}
                        </h4>
                        {topic.badge && (
                          <span className="text-[9px] bg-primary/20 text-primary font-bold px-1.5 py-0.5 rounded">
                            {topic.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-normal">
                        {topic.desc}
                      </p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-end">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {isSelected ? '✓ Chosen' : 'Select'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* STEP 3: Choose Date & Time */}
          <section id="booking-time" className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-border/60">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground font-bold text-xs">
                3
              </span>
              <h2 className="text-lg font-bold text-foreground">
                Select Date & Time Slot (IST)
              </h2>
            </div>

            {/* Horizontal Date Picker */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-2">
                Choose Day
              </label>
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                {availableDates.map((item) => {
                  const isSelected = selectedDate === item.dateStr
                  return (
                    <button
                      key={item.dateStr}
                      aria-pressed={isSelected}
                      aria-label={item.dayName + ' ' + item.dayNum + ' ' + item.monthName}
                      type="button"
                      onClick={() => { setSelectedDate(item.dateStr); setSelectedSlot(''); setSelectionError('') }}
                      className={`flex flex-col items-center justify-center min-w-[70px] py-2.5 px-2 rounded-xl border transition-all shrink-0 ${
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground font-bold shadow-sm'
                          : 'border-border/80 bg-muted/40 hover:bg-muted text-foreground'
                      }`}
                    >
                      <span className="text-[10px] uppercase tracking-wider opacity-80">
                        {item.dayName}
                      </span>
                      <span className="text-base font-extrabold font-mono leading-tight">
                        {item.dayNum}
                      </span>
                      <span className="text-[10px] opacity-80">{item.monthName}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Time Slot Chips */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-2">
                Available Start Times (Indian Standard Time)
              </label>
              {availableSlots.length === 0 && (
                <p role="status" className="text-sm text-muted-foreground">
                  {coaches.length ? 'No available times for this coach and date. Choose another date or coach.' : 'Private coaching availability has not been published yet.'}
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {availableSlots.map((slot) => {
                  const isSelected = selectedSlot === slot
                  return (
                    <button
                      key={slot}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => { setSelectedSlot(slot); setSelectionError('') }}
                      className={`py-2 px-3 rounded-lg border text-xs font-mono font-medium transition-all ${
                        isSelected
                          ? 'border-primary bg-primary/10 text-primary font-bold ring-1 ring-primary/40'
                          : 'border-border/80 bg-background hover:bg-muted text-foreground'
                      }`}
                    >
                      {slotLabel(slot)}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          {/* STEP 4: Goals & Game PGN */}
          <section className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-border/60">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground font-bold text-xs">
                4
              </span>
              <h2 className="text-lg font-bold text-foreground">
                Session Preparation & Goals
              </h2>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <DraftNotice status={bookingDraft.status} discard={() => {
                  setStudentGoals('')
                  setPgnForReview('')
                  void bookingDraft.clear()
                }} />
                <label htmlFor="booking-goals" className="font-semibold text-foreground block mb-1">
                  Specific topics, openings, or questions you want to cover (Optional)
                </label>
                <textarea
                  id="booking-goals"
                  rows={3}
                  value={studentGoals}
                  onChange={e => { setStudentGoals(e.target.value); bookingDraft.save({ goals: e.target.value, pgn: pgnForReview }) }}
                  placeholder="e.g. Need help preparing against the French Defense Winawer, endgame conversion in 4 vs 3 rook endings, or tournament game prep…"
                  className="w-full rounded-xl border border-input bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground resize-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="font-semibold text-foreground">
                    Game PGN for Review (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPgnInput((prev) => !prev)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {showPgnInput ? 'Hide PGN field' : '+ Attach game PGN'}
                  </button>
                </div>
                {(showPgnInput || pgnForReview) && (
                  <textarea
                    rows={3}
                    value={pgnForReview}
                    onChange={e => { setPgnForReview(e.target.value); bookingDraft.save({ goals: studentGoals, pgn: e.target.value }) }}
                    placeholder="[Event &quot;Tournament&quot;] 1. e4 e5 2. Nf3 Nc6 …"
                    className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground resize-none"
                  />
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Summary & Checkout */}
        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <Card role="region" aria-labelledby="booking-summary" className="rounded-2xl border-border shadow-md overflow-hidden">
            <div className="bg-primary/10 border-b border-primary/20 p-4 flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <div>
                <h3 id="booking-summary" className="font-bold text-sm text-foreground">
                  Session Summary
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {demo ? 'Demo only · No payment collected' : 'Review your choices before checkout'}
                </p>
              </div>
            </div>

            <CardContent className="p-5 space-y-4 text-sm">
              <div className="space-y-2.5 pb-4 border-b border-border/60">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Coach:</span>
                  <span className="font-semibold text-foreground">{coachName}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Session Package:</span>
                  <span className="font-semibold text-foreground">
                    {activePricing.name}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Focus Topic:</span>
                  <span className="font-semibold text-primary text-right max-w-[180px]" title={selectedTopic}>
                    {selectedTopic}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="font-semibold text-foreground font-mono">
                    {activePricing.durationMins} Minutes
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Scheduled For:</span>
                  <span className="font-semibold text-primary font-mono text-right">
                    {new Date(selectedDate + 'T12:00:00+05:30').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      timeZone: 'Asia/Kolkata',
                    })}{' '}
                    • {validSlot ? slotLabel(selectedSlot) : 'Choose a time'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Platform:</span>
                  <span className="font-semibold text-foreground flex items-center gap-1">
                    <Video className="w-3.5 h-3.5 text-emerald-500" /> Google Meet
                  </span>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-1.5 pb-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Tuition fee</span>
                  <span>₹{activePricing.price}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Platform & Meet fee</span>
                  <span className="text-emerald-500 font-semibold">Free (₹0)</span>
                </div>
                <div className="pt-2 border-t border-border flex items-center justify-between text-base font-bold text-foreground">
                  <span>{demo ? 'Listed price' : 'Total Amount'}</span>
                  <span className="text-primary font-mono text-xl">
                    ₹{activePricing.price}
                  </span>
                </div>
              </div>

              {/* Checkout Button */}
              {selectionError && <p role="alert" className="text-sm text-destructive">{selectionError}</p>}
              <Button
                size="lg"
                onClick={() => {
                  if (!user) {
                    window.location.href = '/login?redirect=%2Fdashboard%2Fbook-session'
                    return
                  }
                  if (!validSlot) {
                    setSelectionError('Choose an available time for your session.')
                    return
                  }
                  void checkout()
                }}
                disabled={isSubmitting}
                className="hidden lg:inline-flex w-full rounded-xl text-sm font-bold shadow-md gap-2 h-12"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {demo ? 'Confirming…' : 'Opening Checkout…'}
                  </>
                ) : (
                  <>
                    {demo ? 'Confirm demo booking' : `Proceed to Payment (₹${activePricing.price})`}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>

              {!demo && <div className="text-center space-y-1.5">
                <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Secure checkout for India and international buyers
                </p>
                <button
                  type="button"
                  onClick={() => handleCheckout(true)}
                  disabled={isSubmitting}
                  className="text-[11px] text-muted-foreground hover:text-primary transition-colors underline decoration-dotted"
                >
                  Browser blocking payment popups? Click for Direct Checkout
                </button>
              </div>}
            </CardContent>
          </Card>

          {/* Quick FAQ info banner */}
          {!demo && <div className="p-4 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground space-y-1.5">
            <p className="font-semibold text-foreground">📌 How it works:</p>
            <p>1. Pay securely using UPI, Credit/Debit card, or NetBanking.</p>
            <p>2. Coach reviews your goals and shares the dedicated Google Meet room link before class via email and your dashboard.</p>
            <p>3. Coach {coachName} conducts your 1-on-1 session at the scheduled time.</p>
          </div>}
        </div>
      </div>

      {/* Mobile Sticky Checkout Bar */}
      <div className="fixed inset-x-0 bottom-[53px] z-30 flex items-center justify-between gap-3 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <div className="min-w-0">
          <p className="font-mono text-sm font-extrabold text-foreground">₹{activePricing.price}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {validSlot ? `${slotLabel(selectedSlot)} · ${activePricing.durationMins}m` : 'Select a time slot'}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            if (!user) {
              window.location.href = '/login?redirect=%2Fdashboard%2Fbook-session'
              return
            }
            if (!validSlot) {
              setSelectionError('Choose an available time for your session.')
              document.getElementById('booking-time')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              return
            }
            void checkout()
          }}
          disabled={isSubmitting}
          className="shrink-0 rounded-xl px-4 text-xs font-bold"
        >
          {validSlot ? demo ? 'Confirm demo booking' : 'Pay & Book' : 'Choose Time'}
        </Button>
      </div>

      {isPaymentModalOpen && (
        <PaymentCheckoutModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          itemTitle={`1-on-1 Session: ${activePricing.name} (${selectedTopic})`}
          amountINR={activePricing.price}
          bookingType="session"
          sessionType={activePricing.id}
          bookingData={getBookingData()}
          user={user}
          onRazorpaySuccess={async (sessionId) => {
            setIsPaymentModalOpen(false)
            if (sessionId) await bookingDraft.clear()
            router.push(sessionId ? `/dashboard/book-session/confirmation?sessionId=${encodeURIComponent(sessionId)}` : '/dashboard')
          }}
        />
      )}
    </div>
  )
}
