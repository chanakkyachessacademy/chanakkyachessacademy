'use client'

import { useState, useSyncExternalStore } from 'react'
import { Globe } from 'lucide-react'
import { paymentRegionKey, readPaymentRegion, type PaymentRegion } from './payment-region'

const subscribeStorage = (cb: () => void) => {
  window.addEventListener('storage', cb)
  return () => window.removeEventListener('storage', cb)
}

export function PaymentPreferences() {
  const storedRegion = useSyncExternalStore<PaymentRegion | null>(
    subscribeStorage,
    () => readPaymentRegion(),
    () => null,
  )
  const [override, setOverride] = useState<PaymentRegion | null | undefined>(undefined)
  const region = override !== undefined ? override : storedRegion

  return (
    <section
      className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
      aria-labelledby="payment-settings-heading"
    >
      <div className="flex items-center gap-2">
        <Globe aria-hidden="true" className="size-4 text-primary" />
        <h2 id="payment-settings-heading" className="text-sm font-bold text-foreground">
          Payment settings
        </h2>
      </div>
      <label
        htmlFor="preferred-payment-region"
        className="mt-3 block text-xs font-medium text-muted-foreground"
      >
        Preferred payment region
      </label>
      <select
        id="preferred-payment-region"
        value={region ?? ''}
        className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onChange={(event) => {
          const value = event.target.value
          const next = value === 'india' || value === 'international' ? value : null
          if (next) window.localStorage.setItem(paymentRegionKey, next)
          else window.localStorage.removeItem(paymentRegionKey)
          setOverride(next)
        }}
      >
        <option value="">Website default</option>
        <option value="india">India (Razorpay, INR)</option>
        <option value="international">Outside India (Stripe, USD)</option>
      </select>
      <p className="mt-2 text-xs text-muted-foreground">
        Saved on this browser. Checkout displays the gateways enabled by the academy.
      </p>
    </section>
  )
}
