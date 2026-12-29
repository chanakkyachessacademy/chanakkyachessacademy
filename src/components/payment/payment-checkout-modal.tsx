'use client'

import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  CreditCard,
  Building,
  MessageCircle,
  Copy,
  Check,
  ShieldCheck,
  Globe,
  Loader2,
  ExternalLink,
  ArrowRight,
} from 'lucide-react'
import { toast } from 'sonner'
import { paymentRegionKey, readPaymentRegion } from './payment-region'
import { academyConfig } from '@/config/academy.config'

export interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  planId?: string
  itemTitle: string
  amountINR: number
  bookingType: 'subscription' | 'session'
  sessionType?: string
  bookingData?: { coachId: string; scheduledAt: string; studentGoals?: string; pgnForReview?: string }
  billingCycle?: 'monthly' | 'yearly'
  user?: {
    name?: string | null
    email?: string | null
    id?: string | null
  } | null
  onRazorpaySuccess?: (sessionId?: string) => void
  onRazorpayCancel?: () => void
}

export function PaymentCheckoutModal({
  isOpen,
  onClose,
  itemTitle,
  planId,
  amountINR,
  bookingType,
  sessionType,
  billingCycle,
  user,
  bookingData,
  onRazorpaySuccess,
  onRazorpayCancel,
}: PaymentModalProps) {
  const [market, setMarket] = useState<'india' | 'international'>('india')
  const [defaultMarket, setDefaultMarket] = useState<'india' | 'international'>('india')
  const [preferredMarket, setPreferredMarket] = useState<'india' | 'international' | null>(null)
  const [ready, setReady] = useState(false)
  const currency = market === 'india' ? 'INR' : 'USD'
  const [exchangeRate, setExchangeRate] = useState<number>(86)
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'stripe' | 'bank'>('razorpay')
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [hostedCheckoutOpen, setHostedCheckoutOpen] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const [settings, setSettings] = useState<{
    razorpayKeyId: string
    enableRazorpay: boolean
    enableStripe: boolean
    enableBankTransfer: boolean
    bankDetails: {
      accountName: string
      bankName: string
      accountNumber: string
      ifscCode: string
      upiId: string
      whatsappNumber: string
      instructions: string
    }
  }>({
    razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
    enableRazorpay: false,
    enableStripe: false,
    enableBankTransfer: false,
    bankDetails: {
      accountName: academyConfig.name,
      bankName: 'State Bank of India',
      accountNumber: '41238910293',
      ifscCode: 'SBIN0001234',
      upiId: `${academyConfig.contact.whatsapp}@upi`,
      whatsappNumber: academyConfig.contact.whatsapp || '919000000000',
      instructions:
        'Please transfer the amount via UPI or Netbanking, then click below to send your payment screenshot on WhatsApp.',
    },
  })

  useEffect(() => {
    if (!isOpen) return
    const request = new AbortController()
    setReady(false)
    setPreferredMarket(readPaymentRegion())
    fetch('/routes/payment-settings', { cache: 'no-store', signal: request.signal })
      .then(res => {
        if (!res.ok) throw new Error('Payment settings unavailable')
        return res.json()
      })
      .then(data => {
        setDefaultMarket(data.defaultCurrency === 'USD' ? 'international' : 'india')
        if (data.exchangeRate) setExchangeRate(data.exchangeRate)
        setSettings(previous => ({
          razorpayKeyId: data.razorpayKeyId || '',
          enableRazorpay: data.enableRazorpay === true,
          enableStripe: data.enableStripe === true,
          enableBankTransfer: data.enableBankTransfer === true,
          bankDetails: data.bankDetails || previous.bankDetails,
        }))
        setReady(true)
      })
      .catch(() => {
        if (!request.signal.aborted) {
          setSettings(previous => ({ ...previous, enableRazorpay: false, enableStripe: false, enableBankTransfer: false }))
          setReady(true)
        }
      })
    return () => request.abort()
  }, [isOpen])

  const allowIndia = ready && (settings.enableRazorpay || settings.enableBankTransfer)
  const allowInternational = ready && settings.enableStripe
  useEffect(() => {
    const region = preferredMarket ?? defaultMarket
    let next = region
    if (!preferredMarket && region === 'india' && !allowIndia && allowInternational) next = 'international'
    if (!preferredMarket && region === 'international' && !allowInternational && allowIndia) next = 'india'
    setMarket(next)
    setPaymentMethod(next === 'international' ? 'stripe' : settings.enableRazorpay ? 'razorpay' : 'bank')
  }, [preferredMarket, defaultMarket, allowIndia, allowInternational, settings.enableRazorpay])

  const amountUSD = Math.max(1, Math.round(amountINR / exchangeRate))
  const displayAmount = currency === 'USD' ? `$${amountUSD}` : `₹${amountINR}`

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    toast.success(`${field} copied to clipboard`)
    setTimeout(() => setCopiedField(null), 2000)
  }

  // Handle WhatsApp Bank Transfer
  const handleWhatsAppConfirmation = async () => {
    let refId = ''
    try {
      const res = await fetch('/routes/record-bank-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountINR,
          currency: 'INR',
          planName: planId ?? itemTitle,
          bookingType,
          billingCycle,
          bookingData,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Bank transfer could not start')
        return
      }
      if (data?.refId) {
        refId = data.refId
      }
    } catch {
      toast.error('Bank transfer could not start')
      return
    }

    const rawNumber = settings.bankDetails.whatsappNumber.replace(/[^0-9]/g, '')
    const whatsappNum = rawNumber.startsWith('91') ? rawNumber : `91${rawNumber}`

    const msg = [
      `*Payment Confirmation — ${academyConfig.name}*`,
      `---------------------------------------`,
      refId ? `• *Order Ref ID:* ${refId}` : '',
      `• *Student Name:* ${user?.name || 'New Student'}`,
      `• *Email:* ${user?.email || 'N/A'}`,
      `• *Package:* ${itemTitle}`,
      `• *Type:* ${bookingType === 'session' ? '1-on-1 Session' : `Membership (${billingCycle || 'Yearly'})`}`,
      `• *Amount Paid:* ${displayAmount}`,
      `• *Payment Method:* Direct Bank Transfer / UPI`,
      `---------------------------------------`,
      `Attached is my payment screenshot / UTR transaction receipt. Please confirm my enrollment and activate my account!`,
    ].filter(Boolean).join('\n')

    const url = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(msg)}`
    window.open(url, '_blank')
    toast.success('Opening WhatsApp to send payment proof...')
    onClose()
  }

  // Handle Razorpay Checkout
  const handleRazorpay = async () => {
    try {
      setIsLoading(true)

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

      const res = await fetch('/routes/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market: 'india',
          planName: planId ?? itemTitle,
          sessionType,
          bookingType,
          billingCycle,
          bookingData,
        }),
      })

      const orderData = await res.json()
      if (!res.ok) throw new Error(orderData.error || 'Failed to create order')

      const razorpayKey = settings.razorpayKeyId

      const directUrl = `/routes/checkout?orderId=${encodeURIComponent(
        orderData.id
      )}&amount=${encodeURIComponent(orderData.amount)}&name=${encodeURIComponent(
        academyConfig.name
      )}&description=${encodeURIComponent(itemTitle)}&prefillName=${encodeURIComponent(
        user?.name || ''
      )}&prefillEmail=${encodeURIComponent(user?.email || '')}&planName=${encodeURIComponent(planId ?? '')}&billingCycle=${encodeURIComponent(billingCycle ?? 'yearly')}&bookingData=${encodeURIComponent(bookingData ? JSON.stringify(bookingData) : '')}`

      if (!razorpayKey || typeof (window as any).Razorpay === 'undefined') {
        window.location.href = directUrl
        return
      }

      const options = {
        key: razorpayKey,
        modal: {
          backdropclose: true,
          ondismiss: () => {
            setHostedCheckoutOpen(false)
            if (onRazorpayCancel) onRazorpayCancel()
            else toast.info('Payment cancelled')
          },
        },
        amount: orderData.amount,
        currency: 'INR',
        name: academyConfig.name,
        description: itemTitle,
        order_id: orderData.id,
        prefill: {
          name: user?.name || undefined,
          email: user?.email || undefined,
        },
        theme: { color: '#f59e0b' },
        handler: async function (response: any) {
          setHostedCheckoutOpen(false)
          const verifyRes = await fetch('/routes/verify-razorpay-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingType,
              planName: planId ?? itemTitle,
              billingCycle,
              sessionType,
              bookingData,
            }),
          })
          if (verifyRes.ok) {
            toast.success('Payment verified successfully!')
            if (onRazorpaySuccess) {
              const result = await verifyRes.json()
              onRazorpaySuccess(result.sessionId)
            }
            onClose()
            if (bookingType !== 'session' || !onRazorpaySuccess) window.location.reload()
          } else {
            toast.error('Payment verification failed. Please contact support.')
          }
        },
      }

      const rzp = new (window as any).Razorpay(options)
      setHostedCheckoutOpen(true)
      rzp.open()
    } catch (err: any) {
      setHostedCheckoutOpen(false)
      console.error(err)
      toast.error(err.message || 'Error launching Razorpay')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle Stripe Checkout
  const handleStripe = async () => {
    try {
      setIsLoading(true)
      const res = await fetch('/routes/create-stripe-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market: 'international',
          planName: planId ?? itemTitle,
          sessionType,
          bookingType,
          billingCycle,
          bookingData,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to initiate Stripe session')

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error('Stripe session URL missing')
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || 'Stripe payment error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen && !hostedCheckoutOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl p-0 overflow-hidden bg-card border-border/80">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-primary/15 via-primary/5 to-muted/30 p-6 border-b border-border/60">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-primary">
                Secure Checkout
              </span>
              <DialogTitle className="text-xl sm:text-2xl font-extrabold text-foreground mt-0.5">
                {itemTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                Choose your preferred payment method and currency
              </DialogDescription>
            </div>

            <label className="text-xs shrink-0">
              <span className="block mb-1 font-medium">Payment region</span>
              <select
                value={market}
                onChange={event => {
                  const region = event.target.value === 'international' ? 'international' : 'india'
                  window.localStorage.setItem(paymentRegionKey, region)
                  setPreferredMarket(region)
                }}
                disabled={!allowIndia && !allowInternational}
                className="rounded-md border border-border bg-background px-2 py-1"
              >
                <option value="india" disabled={!allowIndia}>India (INR)</option>
                <option value="international" disabled={!allowInternational}>Outside India (USD)</option>
              </select>
            </label>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-foreground font-mono">
              {displayAmount}
            </span>
            <span className="text-xs text-muted-foreground">
              {billingCycle ? `per ${billingCycle === 'monthly' ? 'month' : 'year'}` : 'per session'}
            </span>
            {currency === 'USD' && (
              <Badge variant="outline" className="text-[10px] ml-auto">
                1 USD ≈ ₹{exchangeRate}
              </Badge>
            )}
          </div>
        </div>

        {/* Payment Method Selector Tabs */}
        <div className="p-6 space-y-6">
          {!ready && <p role="status">Loading payment options…</p>}
          {ready && ((market === 'india' && !allowIndia) || (market === 'international' && !allowInternational)) &&
            <p role="status">No payment options are available for this region.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {market === 'india' && ready && settings.enableRazorpay && (
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('razorpay')
                }}
                className={`p-3 rounded-xl border-2 text-left transition-all duration-200 flex flex-col justify-between gap-1.5 ${
                  paymentMethod === 'razorpay'
                    ? 'border-primary bg-primary/5 shadow-xs'
                    : 'border-border/80 hover:bg-muted/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <CreditCard className="w-4 h-4 text-primary" />
                  {currency === 'INR' && (
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                      Instant
                    </Badge>
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Razorpay</div>
                  <div className="text-[10px] text-muted-foreground">UPI, Cards, NetBanking</div>
                </div>
              </button>
            )}

            {market === 'international' && allowInternational && (
              <button
                type="button"
                onClick={() => setPaymentMethod('stripe')}
                className={`p-3 rounded-xl border-2 text-left transition-all duration-200 flex flex-col justify-between gap-1.5 ${
                  paymentMethod === 'stripe'
                    ? 'border-primary bg-primary/5 shadow-xs'
                    : 'border-border/80 hover:bg-muted/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Globe className="w-4 h-4 text-primary" />
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                    Global
                  </Badge>
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Stripe</div>
                  <div className="text-[10px] text-muted-foreground">International cards (USD)</div>
                </div>
              </button>
            )}

            {market === 'india' && ready && settings.enableBankTransfer && (
              <button
                type="button"
                onClick={() => setPaymentMethod('bank')}
                className={`p-3 rounded-xl border-2 text-left transition-all duration-200 flex flex-col justify-between gap-1.5 ${
                  paymentMethod === 'bank'
                    ? 'border-primary bg-primary/5 shadow-xs'
                    : 'border-border/80 hover:bg-muted/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Building className="w-4 h-4 text-emerald-500" />
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Bank / UPI</div>
                  <div className="text-[10px] text-muted-foreground">+ WhatsApp Proof</div>
                </div>
              </button>
            )}
          </div>

          {/* TAB 1: Razorpay Mode */}
          {market === 'india' && ready && settings.enableRazorpay && paymentMethod === 'razorpay' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2 text-xs">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Razorpay 256-Bit SSL Encrypted
                </p>
                <p className="text-muted-foreground">
                  Supports Google Pay, PhonePe, Paytm, BHIM, all major Debit & Credit Cards, and NetBanking across 50+ banks.
                </p>
              </div>

              <Button
                onClick={handleRazorpay}
                disabled={isLoading}
                size="lg"
                className="w-full h-12 text-sm font-bold rounded-xl shadow-md gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting to Razorpay...
                  </>
                ) : (
                  <>
                    Pay ₹{amountINR} via Razorpay
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          )}

          {/* TAB 2: Stripe Mode */}
          {market === 'international' && allowInternational && paymentMethod === 'stripe' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2 text-xs">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-blue-500" />
                  Stripe Global Payment Gateway
                </p>
                <p className="text-muted-foreground">
                  Recommended for international students outside India. Accepts Visa, Mastercard, American Express, Apple Pay, and Google Pay in US dollars.
                </p>
              </div>

              <Button
                onClick={handleStripe}
                disabled={isLoading}
                size="lg"
                className="w-full h-12 text-sm font-bold rounded-xl shadow-md gap-2 bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Opening Stripe Gateway...
                  </>
                ) : (
                  <>
                    Pay {displayAmount} via Stripe
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          )}

          {/* TAB 3: Direct Bank Transfer + WhatsApp Confirmation */}
          {market === 'india' && ready && settings.enableBankTransfer && paymentMethod === 'bank' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border/80 divide-y divide-border/60 bg-muted/20 text-xs">
                <div className="p-3 flex items-center justify-between">
                  <span className="text-muted-foreground">Account Name</span>
                  <span className="font-bold text-foreground">{settings.bankDetails.accountName}</span>
                </div>
                <div className="p-3 flex items-center justify-between">
                  <span className="text-muted-foreground">Bank Name</span>
                  <span className="font-semibold text-foreground">{settings.bankDetails.bankName}</span>
                </div>
                <div className="p-3 flex items-center justify-between">
                  <span className="text-muted-foreground">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-foreground">
                      {settings.bankDetails.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(settings.bankDetails.accountNumber, 'Account Number')
                      }
                      className="text-muted-foreground hover:text-primary transition-colors"
                      title="Copy Account Number"
                    >
                      {copiedField === 'Account Number' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="p-3 flex items-center justify-between">
                  <span className="text-muted-foreground">IFSC Code</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-foreground">
                      {settings.bankDetails.ifscCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(settings.bankDetails.ifscCode, 'IFSC Code')}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      title="Copy IFSC Code"
                    >
                      {copiedField === 'IFSC Code' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                {settings.bankDetails.upiId && (
                  <div className="p-3 flex items-center justify-between">
                    <span className="text-muted-foreground">UPI ID / VPA</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-primary">
                        {settings.bankDetails.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(settings.bankDetails.upiId, 'UPI ID')}
                        className="text-muted-foreground hover:text-primary transition-colors"
                        title="Copy UPI ID"
                      >
                        {copiedField === 'UPI ID' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400">
                <p className="font-semibold mb-1">💬 Instant WhatsApp Verification:</p>
                <p>
                  After transferring {displayAmount}, click the button below to message our academy coordinator with your payment receipt for instant activation.
                </p>
              </div>

              <Button
                onClick={handleWhatsAppConfirmation}
                size="lg"
                className="w-full h-12 text-sm font-bold rounded-xl shadow-md gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <MessageCircle className="w-4 h-4" />
                Confirm & Send Message on WhatsApp
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
