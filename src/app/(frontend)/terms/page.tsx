import React from 'react'
import Link from 'next/link'
import { FileText, ArrowLeft, Award, Building, Mail, Phone, MapPin, CheckCircle2, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { academyConfig } from '@/config/academy.config'

export const metadata = {
  alternates: { canonical: '/terms' },
  title: 'Terms of Service',
  description: `Official terms of service, subscription policies, and code of conduct for ${academyConfig.name}.`,
}

export default function TermsPage() {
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

        <Card className="rounded-3xl border-border shadow-md overflow-hidden bg-card">
          <div className="bg-primary/10 border-b border-primary/20 p-6 md:p-8 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/20 text-primary flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
                  Terms of Service
                </h1>
                <Badge variant="outline" className="text-xs">
                  Updated November 2026
                </Badge>
              </div>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">
                Student &amp; Academy Membership Agreement • {academyConfig.name}
              </p>
            </div>
          </div>

          <CardContent className="p-6 md:p-10 space-y-8 text-sm text-foreground/90 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">1</span>
                Acceptance of Terms
              </h2>
              <p>
                These Terms of Service (&quot;Terms&quot;, &quot;Agreement&quot;) constitute a legally binding agreement between you (&quot;Student&quot;, &quot;User&quot;, &quot;Guardian&quot;, or &quot;You&quot;) and {academyConfig.name} (&quot;Academy&quot;, &quot;We&quot;, &quot;Us&quot;, or &quot;Our&quot;), governed by {academyConfig.coach.title} {academyConfig.coach.name}.
              </p>
              <p className="text-muted-foreground">
                By accessing our website, creating a student account, enrolling in video masterclasses, attempting daily tactical puzzles, or scheduling live coaching sessions, you acknowledge that you have read, understood, and agreed to be bound by these Terms.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">2</span>
                Eligibility and Minor Registration
              </h2>
              <p className="text-muted-foreground">
                Our chess coaching programs are designed for students of all age categories. If the student is under 18 years of age (&quot;Minor&quot;), registration, fee payments, and scheduling must be executed with the explicit consent and supervision of a parent or legal guardian. The parent or guardian agrees to be bound by these Terms on behalf of the minor student.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">3</span>
                Academy Services &amp; Training Curriculum
              </h2>
              <p>
                {academyConfig.name} delivers specialized chess education, including but not limited to:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li>Structured curriculum courses (Foundations, Tactics, Opening Systems, Endgame Technique).</li>
                <li>Pre-recorded instructional video classes and grandmaster game review libraries.</li>
                <li>Daily tactical calculation puzzles with real-time Stockfish 17 chess engine analysis.</li>
                <li>Live 1-on-1 private training sessions conducted online via Google Meet.</li>
                <li>Internal academy tournaments, performance tracking, and attendance management.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">4</span>
                Subscription Plans, Billing &amp; Payment Options
              </h2>
              <p>
                Access to curriculum tracks, video classes, and customized training plans requires an active membership tier (Beginner, Intermediate, or Advanced):
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li><strong>Currencies:</strong> Fees can be billed in Indian Rupees (INR) or US Dollars (USD) for international students.</li>
                <li><strong>Payment Gateways:</strong> Online transactions are handled through authorized, PCI-DSS compliant third-party payment gateways (Razorpay for domestic Indian payments, Stripe for international students) or direct bank transfer / UPI with instant WhatsApp confirmation.</li>
                <li><strong>Billing Cycles:</strong> Memberships are billed in advance on a recurring monthly or annual basis as selected during enrollment.</li>
                <li><strong>Cancellation:</strong> You may cancel recurring billing at any time via your student dashboard. Access to premium content remains active through the conclusion of your current paid billing period.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">5</span>
                1-on-1 Coaching Sessions &amp; Rescheduling Policy
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li><strong>Delivery Medium:</strong> Sessions are conducted via encrypted Google Meet links accessible in your student dashboard and sent to your registered email address.</li>
                <li><strong>Punctuality:</strong> Students are required to join the session promptly at the scheduled time. Coaches will wait up to 15 minutes before marking the session as unattended.</li>
                <li><strong>Rescheduling Notice:</strong> If you need to reschedule a booked private class, notice must be provided at least 12 hours prior to the session start time. Late cancellations or no-shows without prior notice are non-refundable.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">6</span>
                Fair Play &amp; Anti-Cheating Regulations
              </h2>
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Anti-Cheating Policy
                </p>
                <p>
                  Using external chess engines (such as Stockfish, Komodo, or Leela Chess Zero), bots, opening databases, or outside human assistance during competitive academy tournaments or sparring matches is strictly prohibited. Stockfish analysis tools provided on the website are designed strictly for post-game study and tactical archive analysis.
                </p>
              </div>
            </section>

            <section className="space-y-3 border-t border-border pt-6">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                7. Academy Contact &amp; Governance
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-muted/40 p-4 rounded-2xl border border-border/60">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building className="w-4 h-4 text-primary shrink-0" />
                  <span><strong>Academy:</strong> {academyConfig.name}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="w-4 h-4 text-primary shrink-0" />
                  <span><strong>Email:</strong> {academyConfig.contact.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-4 h-4 text-primary shrink-0" />
                  <span><strong>Support:</strong> {academyConfig.contact.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span><strong>Location:</strong> {academyConfig.contact.city}, Tamil Nadu, India</span>
                </div>
              </div>
            </section>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
