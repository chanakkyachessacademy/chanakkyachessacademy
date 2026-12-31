import React from 'react'
import Link from 'next/link'
import { RefreshCcw, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { academyConfig } from '@/config/academy.config'

export const metadata = {
  alternates: { canonical: '/refund-policy' },
  title: 'Refund & Cancellation Policy',
  description: `Refund and session cancellation policies for memberships and 1-on-1 coaching at ${academyConfig.name}.`,
}

export default function RefundPolicyPage() {
  return (
    <main className="min-h-screen bg-background pt-24 pb-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
            <Link href="/">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
          </Button>
        </div>

        <Card className="rounded-3xl border-border shadow-md overflow-hidden">
          <div className="bg-primary/10 border-b border-primary/20 p-6 md:p-8 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/20 text-primary flex items-center justify-center shrink-0">
              <RefreshCcw className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
                Refund & Cancellation Policy
              </h1>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">
                Last updated: November 2026 • {academyConfig.name}
              </p>
            </div>
          </div>

          <CardContent className="p-6 md:p-10 space-y-8 text-sm text-foreground/90 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">1. 1-on-1 Coaching Sessions Rescheduling & Cancellations</h2>
              <p>
                We understand that unexpected schedule conflicts may arise. You may reschedule or cancel your booked 1-on-1 private coaching session by notifying us at least 12 hours prior to the scheduled start time. 
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li>Sessions rescheduled with at least 12 hours notice will be moved to another mutually convenient slot with zero penalty.</li>
                <li>If the coach needs to reschedule due to an emergency or tournament commitment, you will be notified immediately and offered an alternate time or 100% full refund.</li>
                <li>No-shows without prior notice are non-refundable as the coach will have reserved that time and prepared custom training material exclusively for you.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">2. Monthly & Annual Membership Plans</h2>
              <p>
                Subscription plans (Beginner, Intermediate, Advanced) grant immediate, unrestricted access to our digital training library, courses, video classes, and group webinars.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li>You may cancel recurring subscriptions at any time from your account settings. Your benefits will continue until the end of your prepaid billing period.</li>
                <li>If you encounter technical issues preventing access to the courses within the first 7 days of initial subscription, please contact support for assistance or a prorated refund.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">3. Processing of Approved Refunds</h2>
              <p>
                Approved refunds are processed back to the original payment source (UPI, Credit/Debit card, or NetBanking) through Razorpay within 5–7 business days, in accordance with standard bank settlement timelines.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">4. Support Inquiries</h2>
              <p>
                To request a reschedule or refund, email our student coordinator team at{' '}
                <a href={`mailto:${academyConfig.contact.email}`} className="text-primary font-medium hover:underline">
                  {academyConfig.contact.email}
                </a>{' '}
                with your booking reference number or transaction ID.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
