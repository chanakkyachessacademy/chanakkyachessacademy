import type { CollectionConfig, Access } from 'payload'
import { isAdmin } from '@/access/attendance'

const readPaymentAccess: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.roles?.includes('admin') || user.roles?.includes('coach')) return true
  return { user: { equals: user.id } }
}

export const Payments: CollectionConfig = {
  slug: 'payments',
  admin: {
    useAsTitle: 'orderId',
    defaultColumns: ['user', 'amount', 'currency', 'gateway', 'status', 'bookingType', 'createdAt'],
    group: 'Academy Admin',
    description: 'Audit log of all successful, pending, and failed student transactions across Razorpay, Stripe, and Bank Transfer.',
  },
  access: {
    read: readPaymentAccess,
    create: isAdmin,
    update: isAdmin, // Only admins can edit payment statuses directly in admin panel
    delete: isAdmin,
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      label: 'Student / User',
      index: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          type: 'number',
          required: true,
          label: 'Amount Paid / Charged',
        },
        {
          name: 'currency',
          type: 'select',
          required: true,
          defaultValue: 'INR',
          options: [
            { label: 'INR (₹)', value: 'INR' },
            { label: 'USD ($)', value: 'USD' },
          ],
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'pending',
          options: [
            { label: 'Successful', value: 'successful' },
            { label: 'Pending / Processing', value: 'pending' },
            { label: 'Failed', value: 'failed' },
            { label: 'Refunded', value: 'refunded' },
          ],
          index: true,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'gateway',
          type: 'select',
          required: true,
          defaultValue: 'razorpay',
          options: [
            { label: 'Razorpay (Cards / UPI / Netbanking)', value: 'razorpay' },
            { label: 'Stripe (Cards / International)', value: 'stripe' },
            { label: 'Direct Bank Transfer / WhatsApp', value: 'bank_transfer' },
          ],
          index: true,
        },
        {
          name: 'bookingType',
          type: 'select',
          required: true,
          defaultValue: 'subscription',
          options: [
            { label: 'Academy Membership Subscription', value: 'subscription' },
            { label: '1-on-1 Coaching Session', value: 'session' },
            { label: 'Pay-Per-Class Pack', value: 'class_pack' },
            { label: 'Academy Fee', value: 'academy_fee' },
            { label: 'Tournament Entry', value: 'tournament_entry' },
          ],
        },
        {
          name: 'billingCycle',
          type: 'select',
          defaultValue: 'monthly',
          options: [
            { label: 'Monthly', value: 'monthly' },
            { label: 'Yearly', value: 'yearly' },
            { label: 'One-Time Payment', value: 'one_time' },
          ],
        },
      ],
    },
    {
      name: 'planName',
      type: 'text',
      label: 'Plan / Item Name',
      admin: {
        description: 'E.g., "Intermediate Plan", "Grandmaster Plan", "Single 1-on-1 Session"',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'orderId',
          type: 'text',
          label: 'Order ID / Checkout ID',
          index: true,
          admin: {
            description: 'Razorpay order_id, Stripe session_id, or Bank Transfer Ref',
          },
        },
        {
          name: 'paymentId',
          type: 'text',
          label: 'Payment / Transaction ID',
          index: true,
          admin: {
            description: 'Razorpay payment_id, Stripe payment_intent, or bank UTR',
          },
        },
      ],
    },
    {
      name: 'failureReason',
      type: 'text',
      label: 'Failure / Error Reason (if failed)',
      admin: {
        description: 'Records reason if transaction was abandoned or rejected by payment gateway',
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      label: 'Admin / Student Notes',
    },
    {
      name: 'metadata',
      type: 'json',
      label: 'Gateway Metadata / Webhook Response',
      admin: {
        description: 'Raw payload from payment provider for dispute resolution and auditing',
      },
    },
  ],
  timestamps: true,
}
