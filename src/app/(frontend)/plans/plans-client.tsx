'use client'

import React, { useState } from 'react'
import { Check, Loader2, Sparkles, ShieldCheck } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

import { plans, type Plan, type BillingCycle } from '@/lib/plans'
import { academyConfig } from '@/config/academy.config'
import { PaymentCheckoutModal } from '@/components/payment/payment-checkout-modal'

interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  handler: (response: RazorpayResponse) => void
  prefill?: {
    name?: string | null
    email?: string | null
  }
  theme?: {
    color?: string
  }
}

interface RazorpayInstance {
  open: () => void
}

interface RazorpayConstructor {
  new(options: RazorpayOptions): RazorpayInstance
}

interface RazorpayResponse {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

declare global {
  interface Window {
    Razorpay: RazorpayConstructor
  }
}

interface PlansClientUser {
  name?: string | null
  email?: string | null
  plan?: string | null
  isPremium?: boolean | null
}

export function PlansClient({ user }: { user?: PlansClientUser | null }) {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null)
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly')

  const handleSubscription = async (plan: Plan, forceDirect = false) => {
    if (!user) {
      window.location.href = '/login?redirect=/plans'
      return
    }

    try {
      setLoadingPlan(plan.id)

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

      const activeAmount = billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
      const cycleLabel = billingCycle === 'monthly' ? 'Monthly' : 'Yearly'

      // 1. Create Order
      const response = await fetch('/routes/create-razorpay-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: activeAmount,
          planName: plan.name,
          billingCycle,
        }),
      })

      const orderData = await response.json()

      if (!response.ok) {
        throw new Error(orderData.error || 'Failed to create order')
      }

      const directCheckoutUrl = `/routes/checkout?orderId=${encodeURIComponent(
        orderData.id
      )}&amount=${encodeURIComponent(
        orderData.amount
      )}&name=${encodeURIComponent(
        academyConfig.name
      )}&description=${encodeURIComponent(
        `${plan.name} (${cycleLabel}) Subscription`
      )}&prefillName=${encodeURIComponent(
        user.name || ''
      )}&prefillEmail=${encodeURIComponent(
        user.email || ''
      )}&planName=${encodeURIComponent(
        plan.id
      )}&billingCycle=${encodeURIComponent(billingCycle)}`

      if (forceDirect) {
        window.location.href = directCheckoutUrl
        return
      }

      // 2. Open Razorpay Checkout
      const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
      if (!razorpayKey) {
        window.location.href = directCheckoutUrl
        return
      }

      // Ensure any previous instance is cleanly disposed
      if (typeof window !== 'undefined' && (window as any).__activeRzp) {
        try {
          (window as any).__activeRzp.close()
        } catch (e) {}
      }

      const options = {
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency,
        name: academyConfig.name,
        description: `${plan.name} (${cycleLabel}) Subscription`,
        order_id: orderData.id,
        modal: {
          ondismiss: function () {
            setLoadingPlan(null)
          },
          escape: true,
          backdropclose: false,
        },
        retry: {
          enabled: true,
          max_count: 3,
        },
        send_sms_hash: false,
        handler: async function (response: RazorpayResponse) {
          try {
            // 3. Verify Payment
            const verifyResponse = await fetch('/routes/verify-razorpay-payment', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planName: plan.id,
                billingCycle,
              }),
            })

            const verifyData = await verifyResponse.json()

            if (verifyResponse.ok) {
              toast.success(`Subscription successful! Your ${plan.name} (${cycleLabel}) plan is active.`)
              window.location.href = '/video-classes'
            } else {
              throw new Error(verifyData.error || 'Payment verification failed')
            }
          } catch (error) {
            console.error('Verification error:', error)
            const message = error instanceof Error ? error.message : String(error)
            toast.error('Payment verification failed: ' + message)
          } finally {
            setLoadingPlan(null)
          }
        },
        prefill: {
          name: user.name || '',
          email: user.email || '',
        },
        theme: {
          color: '#eab308',
        },
      }

      if (typeof (window as any).Razorpay === 'undefined') {
        window.location.href = directCheckoutUrl
        return
      }

      const razorpay = new (window as any).Razorpay(options)
      ;(window as any).__activeRzp = razorpay
      razorpay.on('payment.failed', function (resp: any) {
        const errorDesc = resp?.error?.description || ''
        if (
          errorDesc.toLowerCase().includes('browser') ||
          errorDesc.toLowerCase().includes('support') ||
          errorDesc.toLowerCase().includes('not supported')
        ) {
          toast.info('Switching to direct checkout window...')
          window.location.href = directCheckoutUrl
          return
        }
        setLoadingPlan(null)
      })
      razorpay.open()
    } catch (error) {
      console.error('Subscription error:', error)
      const message = error instanceof Error ? error.message : String(error)
      toast.error('Error: ' + message)
    } finally {
      setLoadingPlan(null)
    }
  }

  return (
    <div className="space-y-10">
      {/* Monthly vs Yearly Billing Toggle */}
      <div className="flex flex-col items-center justify-center gap-3">
        <div className="inline-flex items-center p-1.5 rounded-full bg-muted/80 border border-border shadow-xs">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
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
            className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
              billingCycle === 'yearly'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <span>Yearly Billing</span>
            <span
              className={`text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full ${
                billingCycle === 'yearly'
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-success/15 text-success border border-success/30'
              }`}
            >
              Save ~60%
            </span>
          </button>
        </div>
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Annual subscriptions include 1 full year access and maximum savings</span>
        </p>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
        {plans.map((plan, index) => {
          const currentPrice = billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
          const perMonthEquivalent =
            billingCycle === 'yearly' ? Math.round(plan.yearlyPrice / 12) : plan.monthlyPrice

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex"
            >
              <Card
                className={`relative w-full flex flex-col justify-between transition-all duration-300 hover:shadow-2xl ${
                  plan.popular
                    ? 'border-primary ring-2 ring-primary/30 shadow-xl shadow-primary/5 md:-translate-y-2'
                    : 'border-border/80 hover:border-primary/40'
                }`}
              >
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-1 text-xs font-bold shadow-md bg-primary text-primary-foreground border-0">
                    Most Popular
                  </Badge>
                )}
                <div>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-2xl font-extrabold">{plan.name}</CardTitle>
                    <CardDescription className="text-sm font-medium">{plan.description}</CardDescription>
                    <div className="mt-5 pt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">
                          ₹{currentPrice}
                        </span>
                        <span className="text-muted-foreground text-sm font-medium">
                          / {billingCycle === 'monthly' ? 'month' : 'year'}
                        </span>
                      </div>
                      {billingCycle === 'yearly' ? (
                        <p className="text-xs text-primary font-semibold mt-1.5">
                          Equivalent to just ₹{perMonthEquivalent}/month
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground mt-1.5">Billed monthly, cancel anytime</p>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      What&apos;s included:
                    </div>
                    <ul className="space-y-3">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5 text-sm text-foreground/90">
                          <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Verified Limit Details */}
                    <div className="mt-6 pt-4 border-t border-border/60">
                      <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                        Verified Access Limit
                      </div>
                      <div className="text-xs text-foreground/80 font-medium flex items-start gap-2 bg-muted/40 p-2.5 rounded-lg border border-border/40">
                        <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{plan.limitsSummary}</span>
                      </div>
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="pt-6 flex flex-col gap-2">
                  <Button
                    className="w-full h-12 text-sm font-bold rounded-xl shadow-md transition-all"
                    variant={plan.popular ? 'default' : 'outline'}
                    onClick={() => {
                      if (!user) {
                        window.location.href = '/login?redirect=/plans'
                        return
                      }
                      setCheckoutPlan(plan)
                    }}
                    disabled={loadingPlan !== null || (user ? user.plan === plan.id : false)}
                  >
                    {loadingPlan === plan.id ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : user?.plan === plan.id ? (
                      'Current Plan'
                    ) : user?.isPremium ? (
                      'Switch Plan'
                    ) : (
                      'Get Started'
                    )}
                  </Button>
                  {user && user.plan !== plan.id && (
                    <button
                      type="button"
                      onClick={() => handleSubscription(plan, true)}
                      disabled={loadingPlan !== null}
                      className="text-[11px] text-muted-foreground hover:text-primary transition-colors underline decoration-dotted"
                    >
                      Browser blocking popups? Direct Checkout
                    </button>
                  )}
                </CardFooter>
              </Card>
            </motion.div>
          )
        })}
      </div>

      {checkoutPlan && (
        <PaymentCheckoutModal
          isOpen={Boolean(checkoutPlan)}
          onClose={() => setCheckoutPlan(null)}
          itemTitle={`${checkoutPlan.name} Plan`}
          planId={checkoutPlan.id}
          amountINR={billingCycle === 'monthly' ? checkoutPlan.monthlyPrice : checkoutPlan.yearlyPrice}
          bookingType="subscription"
          billingCycle={billingCycle}
          user={user}
          onRazorpaySuccess={() => setCheckoutPlan(null)}
        />
      )}
    </div>
  )
}
