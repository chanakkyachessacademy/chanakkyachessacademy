import type { PaymentSetting } from '@/payload-types'

export function checkoutGateways(settings: PaymentSetting) {
  return {
    enableRazorpay: settings.enableRazorpay !== false &&
      Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    enableStripe: settings.enableStripe !== false &&
      Boolean(stripeCredentials(settings).key && stripeCredentials(settings).webhookSecret),
    enableBankTransfer: settings.enableBankTransfer !== false,
  }
}

export function stripeCredentials(settings: PaymentSetting) {
  return {
    key: process.env.STRIPE_SECRET_KEY || settings.stripeSecretKey,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || settings.stripeWebhookSecret,
  }
}

export function exchangeRate(settings: PaymentSetting) {
  const rate = settings.exchangeRateINRtoUSD
  return rate && Number.isFinite(rate) && rate > 0 ? rate : 86
}
