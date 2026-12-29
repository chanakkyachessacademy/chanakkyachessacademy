import { Branches } from '@/components/academy-details'
import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail, MessageCircle, Calendar, Crown } from 'lucide-react'
import { ContactSection } from '@/components/contact-section'
import { Button } from '@/components/ui/button'
import { academyConfig } from '@/config/academy.config'

export const metadata: Metadata = {
  title: `Contact & Admissions | ${academyConfig.name}`,
  description: `Get in touch with ${academyConfig.name} and ${academyConfig.coach.title} ${academyConfig.coach.name} for trial assessments, group batches, and 1-on-1 chess coaching.`,
}

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 relative overflow-hidden">
      {/* Subtle Ambient Brand Glow & Chessboard Watermark */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[620px] h-[320px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div
        className="absolute inset-x-0 top-0 h-[380px] opacity-[0.03] dark:opacity-[0.05] pointer-events-none text-foreground"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* Page Hero */}
      <section className="container max-w-5xl mx-auto px-4 pt-2 pb-6 relative z-10">
        <div className="flex flex-col items-center text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
            <Mail className="w-3.5 h-3.5" />
            <span>Admissions &amp; Direct Support</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-heading font-extrabold tracking-tight text-foreground">
            Contact <span className="text-gradient-brand">&amp; Admissions</span>
          </h1>

          <p className="text-muted-foreground text-sm sm:text-base md:text-lg leading-relaxed">
            Have questions about batch timings, FIDE rating preparation, or private mentorship?
            Reach out directly to <span className="font-semibold text-foreground">{academyConfig.name}</span>.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {academyConfig.contact.whatsapp && (
              <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5">
                <a
                  href={`https://wa.me/${academyConfig.contact.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                  WhatsApp Academy
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5">
              <Link href="/book-session">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                Book 1-on-1 Trial
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5">
              <Link href="/plans">
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                Coaching Plans
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Main Contact Info + Form Section */}
      <Branches />
      <ContactSection compactTop />
    </main>
  )
}
