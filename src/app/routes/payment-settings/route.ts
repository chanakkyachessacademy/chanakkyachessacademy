import { checkoutGateways, exchangeRate as getExchangeRate } from '@/lib/payment-gateways'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { academyConfig } from '@/config/academy.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const payload = await getPayload({ config: configPromise })
    const paymentSettings = await payload.findGlobal({ slug: 'payment-settings', depth: 0 })
    const defaultCurrency = paymentSettings.defaultCurrency || 'INR'
    const exchangeRate = getExchangeRate(paymentSettings)
    const { enableRazorpay, enableStripe, enableBankTransfer } = checkoutGateways(paymentSettings)
    const pricingModel = paymentSettings?.pricingModel || 'both'
    const allowYearlyBilling = paymentSettings?.allowYearlyBilling !== false
    const yearlyDiscountPercentage = paymentSettings?.yearlyDiscountPercentage || 60
    const perClassRates = {
      single: paymentSettings?.singleClassPriceINR || 500,
      pack5: paymentSettings?.pack5ClassesPriceINR || 2250,
      pack10: paymentSettings?.pack10ClassesPriceINR || 4000,
      description: paymentSettings?.perClassDescription || 'Flexible 1-on-1 and small group live coaching sessions with personalized game review.',
    }

    const bankDetails = {
      accountName: paymentSettings?.bankDetails?.accountName || academyConfig.name,
      bankName: paymentSettings?.bankDetails?.bankName || 'State Bank of India',
      accountNumber: paymentSettings?.bankDetails?.accountNumber || '41238910293',
      ifscCode: paymentSettings?.bankDetails?.ifscCode || 'SBIN0001234',
      upiId: paymentSettings?.bankDetails?.upiId || `${academyConfig.contact.whatsapp}@upi`,
      whatsappNumber: paymentSettings?.bankDetails?.whatsappNumber || academyConfig.contact.whatsapp || '919000000000',
      instructions: paymentSettings?.bankDetails?.instructions || 'Please transfer the amount via UPI / IMPS, then click the WhatsApp button to verify your payment and activate your account immediately.',
    }

    const stripePublishableKey =
      paymentSettings?.stripePublishableKey ||
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
      ''

    const razorpayKeyId =
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      process.env.RAZORPAY_KEY_ID ||
      ''

    return NextResponse.json({
      defaultCurrency,
      exchangeRate,
      enableRazorpay,
      enableStripe,
      enableBankTransfer,
      pricingModel,
      allowYearlyBilling,
      yearlyDiscountPercentage,
      perClassRates,
      bankDetails,
      stripePublishableKey,
      razorpayKeyId,
    })
  } catch (error: any) {
    console.error('Error fetching payment settings:', error)
    return NextResponse.json(
      {
        defaultCurrency: 'INR',
        exchangeRate: 86,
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
          instructions: 'Please transfer via UPI or bank transfer and confirm via WhatsApp.',
        },
        stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
        razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || '',
      },
      { status: 200 }
    )
  }
}
