'use client'

import React, { useState, useEffect } from 'react'
import { Check, Crown, Sparkles, ShieldCheck, Zap, Calendar, CreditCard, ChevronRight, History, ExternalLink, X, Clock, Award } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { plans, type Plan, type BillingCycle } from '@/lib/plans'
import { academyConfig } from '@/config/academy.config'
import { PaymentCheckoutModal } from '@/components/payment/payment-checkout-modal'
import Link from 'next/link'

interface PricingSectionProps {
  headingLevel?: "h1" | "h2"
  user?: {
    id?: string | null
    name?: string | null
    email?: string | null
    plan?: string | null
    isPremium?: boolean | null
    billingCycle?: string | null
    subscriptionExpiresAt?: string | null
  } | null
}

interface PaymentRecord {
  id: string
  amount: number
  currency: string
  gateway: string
  status: string
  planName?: string
  billingCycle?: string
  orderId?: string
  paymentId?: string
  createdAt: string
}

export function PricingSection({ user, headingLevel: Heading = "h2" }: PricingSectionProps) {
  const [model, setModel] = useState<'subscriptions' | 'per_class'>('subscriptions')
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly')
  const [pricingSettings, setPricingSettings] = useState<{
    pricingModel: 'both' | 'subscriptions_only' | 'per_class_only'
    yearlyDiscountPercentage: number
    perClassRates: {
      single: number
      pack5: number
      pack10: number
      description: string
    }
  }>({
    pricingModel: 'both',
    yearlyDiscountPercentage: 60,
    perClassRates: {
      single: 500,
      pack5: 2250,
      pack10: 4000,
      description: 'Book flexible 1-on-1 and small group live coaching sessions with personalized game review.',
    },
  })

  // Checkout modal state
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false)
  const [paymentCancelled, setPaymentCancelled] = useState(false)
  const [selectedItem, setSelectedItem] = useState<{
    planId?: string
    title: string
    amount: number
    bookingType: 'subscription' | 'session'
    sessionType?: string
    billingCycle?: 'monthly' | 'yearly'
  }>({
    title: 'Intermediate Plan',
    planId: 'intermediate',
    amount: 999,
    bookingType: 'subscription',
    billingCycle: 'yearly',
  })

  // Manage Plan & Payments Modal State
  const [manageModalOpen, setManageModalOpen] = useState(false)
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [loadingPayments, setLoadingPayments] = useState(false)

  useEffect(() => {
    fetch('/routes/payment-settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setPricingSettings({
            pricingModel: data.pricingModel || 'both',
            yearlyDiscountPercentage: data.yearlyDiscountPercentage || 60,
            perClassRates: data.perClassRates || {
              single: 500,
              pack5: 2250,
              pack10: 4000,
              description: 'Book flexible 1-on-1 and small group live coaching sessions with personalized game review.',
            },
          })
          if (data.pricingModel === 'per_class_only') {
            setModel('per_class')
          }
        }
      })
      .catch(() => {})
  }, [])

  const openManageModal = () => {
    setManageModalOpen(true)
    if (user?.id) {
      setLoadingPayments(true)
      fetch('/routes/user-payments')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.payments) {
            setPayments(data.payments)
          }
        })
        .catch((e) => console.error('Error fetching payments:', e))
        .finally(() => setLoadingPayments(false))
    }
  }

  const handleSelectPlan = (plan: Plan) => {
    if (!user) {
      window.location.href = '/login?redirect=/plans%23membership'
      return
    }
    const amount = billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
    setSelectedItem({
      planId: plan.id,
      title: `${plan.name} (${billingCycle === 'monthly' ? 'Monthly' : 'Yearly'})`,
      amount,
      bookingType: 'subscription',
      billingCycle,
    })
    setPaymentCancelled(false)
    setCheckoutModalOpen(true)
  }

  const handleSelectClassPack = (packTitle: string, amount: number) => {
    if (!user) {
      window.location.href = '/login?redirect=/plans%23membership'
      return
    }
    setSelectedItem({
      title: packTitle,
      amount,
      bookingType: 'session',
      sessionType: packTitle,
    })
    setPaymentCancelled(false)
    setCheckoutModalOpen(true)
  }

  const userPlanName = user?.plan ? user.plan.toUpperCase() : 'FREE EXPLORER'
  const isUserPremium = user?.isPremium && (user as any)?.subscriptionExpiresAt ? new Date((user as any).subscriptionExpiresAt) > new Date() : false

  return (
    <section id="membership-plans" className="py-24 bg-muted/20 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10 max-w-7xl">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
          <Badge variant="outline" className="px-4 py-1.5 border-primary/40 bg-primary/10 text-primary font-semibold text-xs tracking-wider uppercase">
            Transparent & Flexible Pricing
          </Badge>
          <Heading className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Invest in Your Chess Excellence
          </Heading>
          <p className="text-muted-foreground text-base sm:text-lg">
            Choose the membership tier or flexible per-class coaching pack that best fits your schedule and competitive ambitions.
          </p>
        </div>

        {/* Current Plan & Manage Payments Banner for Logged-In Users */}
        {user && (
          <div className="max-w-4xl mx-auto mb-12 p-5 rounded-2xl bg-card border border-border/80 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-left">
              <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                <Crown className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Your Active Tier</span>
                  <Badge variant={isUserPremium ? 'default' : 'secondary'} className="font-bold text-xs uppercase">
                    {userPlanName}
                  </Badge>
                </div>
                <p className="text-sm text-foreground/80 mt-0.5" suppressHydrationWarning>
                  {isUserPremium
                    ? `Active Membership • Valid until ${(user as any).subscriptionExpiresAt ? new Date((user as any).subscriptionExpiresAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Active'}`
                    : 'Free access to public daily puzzles and beginner intro lessons.'}
                </p>
              </div>
            </div>

            <Button
              onClick={openManageModal}
              variant="outline"
              className="gap-2 border-primary/40 hover:bg-primary/10 text-foreground shrink-0 shadow-xs"
            >
              <CreditCard className="w-4 h-4 text-primary" />
              Manage Plan & Payments
            </Button>
          </div>
        )}

        {paymentCancelled && (
          <p role="status" className="mx-auto mb-8 max-w-4xl rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm">
            Payment cancelled. Your current plan is unchanged. You can try again from this page.
          </p>
        )}

        {/* Primary Pricing Model Toggle (Only shown if 'both' is enabled) */}
        {pricingSettings.pricingModel === 'both' && (
          <div className="flex justify-center mb-8">
            <div className="p-1 rounded-xl bg-muted/80 border border-border inline-flex">
              <button
                type="button"
                onClick={() => setModel('subscriptions')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  model === 'subscriptions'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Award className="w-4 h-4 text-primary" />
                Monthly / Yearly Memberships
              </button>
              <button
                type="button"
                onClick={() => setModel('per_class')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  model === 'per_class'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Zap className="w-4 h-4 text-amber-500" />
                Pay-Per-Class Sessions
              </button>
            </div>
          </div>
        )}

        {/* 1. MEMBERSHIP PLANS VIEW */}
        {model === 'subscriptions' && (
          <div className="space-y-10">
            {/* Monthly vs. Yearly Switch */}
            <div className="flex items-center justify-center">
              <div className="p-1 rounded-full bg-muted/80 border border-border inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${
                    billingCycle === 'monthly'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Monthly Billing
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-semibold transition-all ${
                    billingCycle === 'yearly'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>Yearly Billing</span>
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    billingCycle === 'yearly'
                      ? 'bg-black text-amber-300'
                      : 'bg-primary/20 text-primary'
                  }`}>
                    Save {pricingSettings.yearlyDiscountPercentage}%
                  </span>
                </button>
              </div>
            </div>

            {/* 3 Membership Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {plans.map((plan) => {
                const isPopular = plan.popular
                const price = billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
                const isCurrentPlan = user?.plan?.toLowerCase() === plan.id.toLowerCase() && isUserPremium

                return (
                  <Card
                    key={plan.id}
                    role="region" aria-label={plan.name}
                    className={`relative flex flex-col justify-between transition-all duration-300 hover:shadow-xl ${
                      isPopular
                        ? 'border-primary ring-2 ring-primary/20 shadow-lg bg-card/95'
                        : 'border-border/80 bg-card hover:border-primary/50'
                    }`}
                  >
                    {isPopular && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                        <Badge className="bg-primary hover:bg-primary text-primary-foreground font-bold px-3 py-1 shadow-md gap-1">
                          <Sparkles className="w-3 h-3" />
                          MOST POPULAR CHOICE
                        </Badge>
                      </div>
                    )}

                    <CardHeader className="pt-8">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                          <CardDescription className="text-sm mt-1">{plan.description}</CardDescription>
                        </div>
                      </div>

                      <div className="mt-4 flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold tracking-tight">₹{price}</span>
                        <span className="text-muted-foreground text-sm font-medium">
                          /{billingCycle === 'monthly' ? 'month' : 'year'}
                        </span>
                      </div>

                      {billingCycle === 'yearly' && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                          Equivalent to ~₹{Math.round(price / 12)}/month (Billed annually)
                        </p>
                      )}
                    </CardHeader>

                    <CardContent className="flex-1">
                      <div className="border-t border-border/60 my-4" />
                      <ul className="space-y-3 text-sm">
                        {plan.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <div className="mt-0.5 rounded-full p-0.5 bg-primary/20 text-primary shrink-0">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-foreground/90">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>

                    <CardFooter className="pt-4 pb-6">
                      <Button
                        onClick={() => handleSelectPlan(plan)}
                        disabled={isCurrentPlan}
                        className={`w-full py-6 font-bold text-sm rounded-xl shadow-md gap-2 ${
                          isPopular
                            ? 'bg-primary hover:bg-primary/90 text-primary-foreground'
                            : 'border border-primary/50 bg-background hover:bg-primary/10 text-foreground'
                        }`}
                      >
                        {isCurrentPlan ? (
                          <>
                            <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            Current Active Plan
                          </>
                        ) : (
                          <>
                            Enroll in {plan.name}
                            <ChevronRight className="w-4 h-4" />
                          </>
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          </div>
        )}

        {/* 2. PAY-PER-CLASS / SESSION VIEW */}
        {model === 'per_class' && (
          <div className="space-y-8 max-w-5xl mx-auto">
            <div className="text-center max-w-xl mx-auto">
              <h3 className="text-2xl font-bold mb-2">Flexible Per-Class Coaching Packages</h3>
              <p className="text-muted-foreground text-sm">
                {pricingSettings.perClassRates.description}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Single Class */}
              <Card className="flex flex-col justify-between border-border/80 bg-card hover:border-primary/50 transition-all hover:shadow-lg">
                <CardHeader>
                  <Badge variant="outline" className="w-fit mb-2">Pay As You Go</Badge>
                  <CardTitle className="text-xl font-bold">Single 1-on-1 Class</CardTitle>
                  <CardDescription>1 Hour Dedicated Personal Session</CardDescription>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold">₹{pricingSettings.perClassRates.single}</span>
                    <span className="text-muted-foreground text-sm">/ session</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="border-t border-border/60 my-2" />
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> 60 mins 1-on-1 with Coach</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Targeted Opening or Tactical Training</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Live Interactive Board & Video</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Game PGN Analysis with Stockfish 17</div>
                </CardContent>
                <CardFooter className="pb-6">
                  <Button
                    onClick={() => handleSelectClassPack('Single 1-on-1 Class', pricingSettings.perClassRates.single)}
                    className="w-full py-5 rounded-xl border border-primary/40 bg-background hover:bg-primary/10 text-foreground font-semibold"
                  >
                    Book 1 Class
                  </Button>
                </CardFooter>
              </Card>

              {/* 5-Class Pack */}
              <Card className="flex flex-col justify-between border-primary ring-2 ring-primary/20 shadow-lg bg-card/95 relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground font-bold px-3 py-1">BEST ACCELERATOR</Badge>
                </div>
                <CardHeader className="pt-8">
                  <Badge variant="outline" className="w-fit mb-2 border-emerald-500/40 text-emerald-500">Save 10%</Badge>
                  <CardTitle className="text-xl font-bold">5-Class Coaching Pack</CardTitle>
                  <CardDescription>Structured 5-Week Improvement Cycle</CardDescription>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold">₹{pricingSettings.perClassRates.pack5}</span>
                    <span className="text-muted-foreground text-sm">/ 5 classes</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 font-medium">Just ₹{Math.round(pricingSettings.perClassRates.pack5 / 5)} per 60-min session</p>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="border-t border-border/60 my-2" />
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> 5 × 60-Minute 1-on-1 Coaching</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Personalized Rating Growth Roadmap</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Post-Session Homework & Studies</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Flexible Schedule Booking with Coach</div>
                </CardContent>
                <CardFooter className="pb-6">
                  <Button
                    onClick={() => handleSelectClassPack('5-Class Coaching Pack', pricingSettings.perClassRates.pack5)}
                    className="w-full py-5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md"
                  >
                    Book 5-Class Pack
                  </Button>
                </CardFooter>
              </Card>

              {/* 10-Class Pack */}
              <Card className="flex flex-col justify-between border-border/80 bg-card hover:border-primary/50 transition-all hover:shadow-lg">
                <CardHeader>
                  <Badge variant="outline" className="w-fit mb-2 border-primary/40 text-primary font-bold">Save 20%</Badge>
                  <CardTitle className="text-xl font-bold">10-Class Master Pack</CardTitle>
                  <CardDescription>Comprehensive Masterclass Preparation</CardDescription>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold">₹{pricingSettings.perClassRates.pack10}</span>
                    <span className="text-muted-foreground text-sm">/ 10 classes</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 font-medium">Just ₹{Math.round(pricingSettings.perClassRates.pack10 / 10)} per 60-min session</p>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="border-t border-border/60 my-2" />
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> 10 × 60-Minute Deep Coaching</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Full Repertoire & Tournament Prep</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Direct WhatsApp Coach Q&A Access</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Lifetime Access to Recorded Lessons</div>
                </CardContent>
                <CardFooter className="pb-6">
                  <Button
                    onClick={() => handleSelectClassPack('10-Class Master Pack', pricingSettings.perClassRates.pack10)}
                    className="w-full py-5 rounded-xl border border-primary/40 bg-background hover:bg-primary/10 text-foreground font-semibold"
                  >
                    Book 10-Class Pack
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        )}

        {/* Trust Badges Footer */}
        <div className="mt-16 pt-8 border-t border-border/60 flex flex-wrap items-center justify-center gap-8 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>256-Bit SSL Encrypted Checkout</span>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <span>Razorpay • Stripe • Direct Bank / UPI</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Instant Digital Course Activation</span>
          </div>
        </div>
      </div>

      {/* Multi-Gateway Checkout Modal */}
      <PaymentCheckoutModal
        isOpen={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        itemTitle={selectedItem.title}
        planId={selectedItem.planId}
        amountINR={selectedItem.amount}
        bookingType={selectedItem.bookingType}
        sessionType={selectedItem.sessionType}
        billingCycle={selectedItem.billingCycle}
        user={user}
        onRazorpayCancel={() => {
          setCheckoutModalOpen(false)
          setPaymentCancelled(true)
        }}
        onRazorpaySuccess={() => {
          setCheckoutModalOpen(false)
          window.location.reload()
        }}
      />

      {/* Manage Plan & Payments History Modal */}
      <Dialog open={manageModalOpen} onOpenChange={setManageModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <CreditCard className="w-5 h-5 text-primary" />
              Manage Plan & Payment History
            </DialogTitle>
            <DialogDescription>
              Review your current subscription status, past payment records, and academy receipts.
            </DialogDescription>
          </DialogHeader>

          {/* Current Membership Card */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border mt-3 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase font-bold text-muted-foreground">Current Membership</span>
                <h4 className="text-lg font-bold text-foreground mt-0.5">{userPlanName}</h4>
              </div>
              <Badge variant={isUserPremium ? 'default' : 'secondary'} className="uppercase font-bold">
                {isUserPremium ? 'Active' : 'Free / Expired'}
              </Badge>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>Email: <span className="font-mono text-foreground">{user?.email}</span></p>
              {(user as any)?.subscriptionExpiresAt && (
                <p>Expires on: <span className="text-foreground font-semibold">{new Date((user as any).subscriptionExpiresAt).toLocaleDateString()}</span></p>
              )}
            </div>
          </div>

          {/* Payment History Table */}
          <div className="mt-6 space-y-3">
            <h4 className="text-sm font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              Recent Transactions & Invoices
            </h4>

            {loadingPayments ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Loading payment records...
              </div>
            ) : payments.length === 0 ? (
              <div className="py-8 text-center rounded-xl bg-muted/20 border border-dashed border-border text-sm text-muted-foreground">
                No payment transactions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto border border-border rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/60 text-muted-foreground uppercase font-semibold">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Plan / Item</th>
                      <th className="p-2.5">Gateway</th>
                      <th className="p-2.5">Amount</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {payments.map((p) => {
                      const date = new Date(p.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                      const isSuccess = p.status === 'successful'
                      const isPending = p.status === 'pending'
                      const statusColor = isSuccess
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : isPending
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                        : 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30'

                      return (
                        <tr key={p.id} className="hover:bg-muted/30">
                          <td className="p-2.5 text-muted-foreground whitespace-nowrap">{date}</td>
                          <td className="p-2.5 font-medium text-foreground">
                            {p.planName || 'Membership'}
                            {isSuccess && p.paymentId && (
                              <p className="mt-1 break-all text-muted-foreground">
                                Receipt reference {p.paymentId}
                              </p>
                            )}
                          </td>
                          <td className="p-2.5 uppercase font-mono text-[11px] text-muted-foreground">{p.gateway}</td>
                          <td className="p-2.5 font-bold whitespace-nowrap">
                            {p.currency === 'USD' ? '$' : '₹'}{p.amount}
                          </td>
                          <td className="p-2.5">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-bold uppercase ${statusColor}`}
                            >
                              {p.status}
                            </Badge>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-border flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setManageModalOpen(false)}>
              Close
            </Button>
            <Button asChild className="bg-primary text-primary-foreground font-semibold">
              <Link href="/one-on-one">
                Book 1-on-1 Session
              </Link>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
