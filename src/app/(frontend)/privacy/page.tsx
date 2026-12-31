import React from 'react'
import Link from 'next/link'
import { ShieldCheck, ArrowLeft, Lock, Award, Building, Mail, Phone, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { academyConfig } from '@/config/academy.config'

export const metadata = {
  alternates: { canonical: '/privacy-policy' },
  title: 'Privacy Policy',
  description: `Official privacy policy and data governance practices at ${academyConfig.name}.`,
}

export default function PrivacyPage() {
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
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
                  Privacy Policy
                </h1>
                <Badge variant="outline" className="text-xs">
                  Updated November 2026
                </Badge>
              </div>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">
                Official Data Protection &amp; Governance Statement • {academyConfig.name}
              </p>
            </div>
          </div>

          <CardContent className="p-6 md:p-10 space-y-8 text-sm text-foreground/90 leading-relaxed">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">1</span>
                Overview &amp; Commitment to Privacy
              </h2>
              <p>
                {academyConfig.name} (&quot;Academy&quot;, &quot;We&quot;, &quot;Us&quot;, or &quot;Our&quot;) respects the personal privacy of our students, guardians, instructors, and website visitors. This Privacy Policy details the types of personal data we collect, why we collect it, how it is safeguarded, and the rights you retain over your information in accordance with applicable data protection laws.
              </p>
              <p className="text-muted-foreground">
                We adhere strictly to the principle of data minimization: we collect only information necessary to deliver high-quality chess coaching, facilitate live training sessions, process course transactions, and maintain student progress tracking.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">2</span>
                Information We Collect
              </h2>
              <p>Depending on your interactions with our academy platform, we may collect the following categories of information:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li><strong>Account Identification:</strong> Full name, email address, password hash (encrypted), and selected chess skill level (Beginner, Intermediate, Advanced).</li>
                <li><strong>Guardian Details (for minors):</strong> Parent/guardian name, contact email address, and emergency phone/WhatsApp number.</li>
                <li><strong>Academic &amp; Training Data:</strong> Course enrollment progress, video lesson completion status, attendance records, tactical puzzle streaks, and game PGN files submitted for coaching analysis.</li>
                <li><strong>Scheduling Data:</strong> Requested dates, preferred training disciplines, and Google Meet session attendance timestamps.</li>
                <li><strong>Transaction Records:</strong> Payment gateway transaction IDs (Razorpay for domestic UPI/Cards, Stripe for international cards), plan tier, bank transfer verification notes, and invoice dates. (We never store banking PINs, CVVs, or card numbers).</li>
                <li><strong>Technical Logs:</strong> IP address, browser type, device information, and anonymous session access metrics to maintain platform security.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">3</span>
                Purpose &amp; Legal Basis for Processing
              </h2>
              <p>We process your personal information strictly for legitimate educational and administrative purposes:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li>To provide student portal authentication and maintain your learning dashboard.</li>
                <li>To conduct 1-on-1 private coaching sessions and send verified Google Meet room links.</li>
                <li>To track homework submissions, attendance certificates, and tournament leaderboards.</li>
                <li>To generate automated payment receipts and billing confirmations.</li>
                <li>To detect, prevent, and mitigate unauthorized account access and security violations.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">4</span>
                Payment Processing Security
              </h2>
              <p>
                All online financial transactions are processed through certified PCI-DSS Level 1 compliant payment processors (Razorpay for domestic Indian payments and Stripe for international transactions) or via verified direct bank transfer / UPI. Your sensitive financial data (credit card numbers, debit card details, UPI credentials, and net-banking credentials) are encrypted directly by the payment processor and are never transmitted to, viewed by, or stored on our academy servers.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">5</span>
                Data Sharing &amp; Third-Party Disclosures
              </h2>
              <p className="font-semibold text-foreground">
                We do not sell, rent, monetize, or trade student personal data with advertisers or third parties.
              </p>
              <p className="text-muted-foreground">
                Information is shared solely with vetted technical service providers strictly required to deliver the academy services:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li><strong>Google Workspace (Google Meet):</strong> For hosting encrypted video conferencing and personalized chess instruction.</li>
                <li><strong>Razorpay &amp; Stripe:</strong> For processing online payments and subscription billings.</li>
                <li><strong>Resend / Email Delivery:</strong> For dispatching transactional booking confirmations and password reset notifications.</li>
                <li><strong>Legal Obligations:</strong> We may disclose data if mandated by law, court order, or governmental authorities.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">6</span>
                Cookies and Local Storage
              </h2>
              <p className="text-muted-foreground">
                Our website uses cookies and browser local storage strictly for essential operational functionality:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                <li><strong>Authentication Tokens:</strong> Secure HTTP-only cookies to keep you signed in securely without repeatedly prompting for credentials.</li>
                <li><strong>UI Preferences:</strong> Local storage flags to remember your dark/light theme choice and chessboard piece set preferences.</li>
                <li><strong>Offline Puzzle Caching:</strong> Storing daily tactical puzzles locally (via Dexie IndexedDB) to enable instant board loading.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center font-bold">7</span>
                Data Retention &amp; Student Rights
              </h2>
              <p className="text-muted-foreground">
                We retain student training data and attendance logs for the duration of your active enrollment and for a reasonable period thereafter to facilitate course re-enrollment or certification requests. You have the right to request a complete export of your student profile, correction of inaccurate details, or permanent deletion of your account and personal records by contacting our support desk.
              </p>
            </section>

            <section className="space-y-3 border-t border-border pt-6">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                8. Privacy Officer &amp; Academy Contact
              </h2>
              <p className="text-muted-foreground">
                If you have any questions or concerns regarding this Privacy Policy or data governance practices at {academyConfig.name}, please contact our administrative desk:
              </p>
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
                  <span><strong>Phone / WhatsApp:</strong> {academyConfig.contact.phone}</span>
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
