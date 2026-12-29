import type { GlobalConfig } from 'payload'
import { academyConfig } from '@/config/academy.config'

export const PaymentSettings: GlobalConfig = {
  slug: 'payment-settings',
  label: 'Payment & Gateway Settings',
  admin: {
    group: 'Academy Admin',
    description: 'Configure payment gateways (Razorpay, Stripe), currencies, and direct bank transfer details.',
  },
  access: {
    read: () => true, // Publicly readable for checkout options, secret keys stripped or restricted
    update: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Fee Structure & Model',
          description: 'Choose whether your academy charges monthly/yearly memberships, per-class/session fees, or offers both options.',
          fields: [
            {
              name: 'pricingModel',
              type: 'select',
              label: 'Academy Pricing Model',
              defaultValue: 'both',
              required: true,
              options: [
                {
                  label: 'Both (Subscriptions & Pay-Per-Class) - Recommended for Universal Academy',
                  value: 'both',
                },
                {
                  label: 'Subscriptions Only (Monthly & Yearly Membership Plans)',
                  value: 'subscriptions_only',
                },
                {
                  label: 'Pay-Per-Class Only (Charge Per Session / Hourly Rate)',
                  value: 'per_class_only',
                },
              ],
              admin: {
                description: 'Select the charging structure offered to students on the website homepage and plans section.',
              },
            },
            {
              name: 'allowYearlyBilling',
              type: 'checkbox',
              label: 'Offer Yearly Billing Discount for Memberships',
              defaultValue: true,
            },
            {
              name: 'yearlyDiscountPercentage',
              type: 'number',
              label: 'Yearly Discount Percentage (%)',
              defaultValue: 60,
              admin: {
                description: 'Displays savings badge on the Monthly vs Yearly toggle switch (e.g. 60%).',
              },
            },
            {
              type: 'collapsible',
              label: 'Per-Class Pricing Options',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'singleClassPriceINR',
                      type: 'number',
                      label: 'Single 1-on-1 Class (INR ₹)',
                      defaultValue: 500,
                      required: true,
                    },
                    {
                      name: 'pack5ClassesPriceINR',
                      type: 'number',
                      label: '5-Class Pack (INR ₹)',
                      defaultValue: 2250,
                      required: true,
                    },
                    {
                      name: 'pack10ClassesPriceINR',
                      type: 'number',
                      label: '10-Class Pack (INR ₹)',
                      defaultValue: 4000,
                      required: true,
                    },
                  ],
                },
                {
                  name: 'perClassDescription',
                  type: 'text',
                  label: 'Per-Class Pack Description',
                  defaultValue: 'Book flexible 1-on-1 and small group live coaching sessions with personalized game review.',
                },
              ],
            },
          ],
        },
        {
          label: 'Gateways & Currency',
          fields: [
            {
              name: 'defaultCurrency',
              type: 'select',
              label: 'Default Currency',
              defaultValue: 'INR',
              required: true,
              options: [
                { label: 'INR (₹) - Indian Rupee', value: 'INR' },
                { label: 'USD ($) - US Dollar', value: 'USD' },
              ],
              admin: {
                description: 'Default currency presented to visitors on plans and booking pages.',
              },
            },
            {
              name: 'exchangeRateINRtoUSD',
              type: 'number',
              label: 'Exchange Rate (1 USD in INR)',
              defaultValue: 86,
              required: true,
              admin: {
                description: 'Approximate exchange rate used to convert INR prices to USD for international students.',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'enableRazorpay',
                  type: 'checkbox',
                  label: 'Enable Razorpay (Cards, UPI, Netbanking - INR)',
                  defaultValue: true,
                },
                {
                  name: 'enableStripe',
                  type: 'checkbox',
                  label: 'Enable Stripe (International Cards & Currencies)',
                  defaultValue: true,
                },
                {
                  name: 'enableBankTransfer',
                  type: 'checkbox',
                  label: 'Enable Direct Bank Transfer + WhatsApp Confirmation',
                  defaultValue: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Stripe Config',
          fields: [
            {
              name: 'stripePublishableKey',
              type: 'text',
              label: 'Stripe Publishable Key',
              admin: {
                placeholder: 'pk_live_... or pk_test_...',
                description: 'Leave blank to use NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY environment variable.',
              },
            },
            {
              name: 'stripeSecretKey',
              type: 'text',
              label: 'Stripe Secret Key',
              access: {
                read: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
              },
              admin: {
                placeholder: 'sk_live_... or sk_test_...',
                description: 'Protected. Leave blank to use STRIPE_SECRET_KEY environment variable.',
              },
            },
            {
              name: 'stripeWebhookSecret',
              type: 'text',
              label: 'Stripe Webhook Secret',
              access: {
                read: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
              },
              admin: {
                placeholder: 'whsec_...',
                description: 'Protected. Used to verify Stripe webhook signatures.',
              },
            },
          ],
        },
        {
          label: 'Bank & WhatsApp Transfer',
          fields: [
            {
              name: 'bankDetails',
              type: 'group',
              label: 'Academy Bank Account Information',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'accountName',
                      type: 'text',
                      label: 'Account Holder Name',
                      defaultValue: academyConfig.name,
                      required: true,
                    },
                    {
                      name: 'bankName',
                      type: 'text',
                      label: 'Bank Name',
                      defaultValue: 'State Bank of India',
                      required: true,
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'accountNumber',
                      type: 'text',
                      label: 'Account Number',
                      defaultValue: '41238910293',
                      required: true,
                    },
                    {
                      name: 'ifscCode',
                      type: 'text',
                      label: 'IFSC Code',
                      defaultValue: 'SBIN0001234',
                      required: true,
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'upiId',
                      type: 'text',
                      label: 'UPI ID / VPA',
                      defaultValue: `${academyConfig.contact.whatsapp}@upi`,
                    },
                    {
                      name: 'whatsappNumber',
                      type: 'text',
                      label: 'WhatsApp Confirmation Number (with Country Code)',
                      defaultValue: academyConfig.contact.whatsapp || '919000000000',
                      required: true,
                    },
                  ],
                },
                {
                  name: 'instructions',
                  type: 'textarea',
                  label: 'Payment Instructions for Students',
                  defaultValue: 'Please make payment via NEFT/IMPS or UPI, then click the WhatsApp button to send your payment screenshot and account email for instant verification and activation.',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
