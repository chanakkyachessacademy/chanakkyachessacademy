import { CoachingFees } from '@/components/academy-details'
import React from 'react'
import type { Metadata } from 'next'
import { getCurrentUser } from '@/lib/auth'
import { PricingSection } from '@/components/pricing-section'
import { academyConfig } from '@/config/academy.config'

export const metadata: Metadata = {
  title: `Membership & Pricing Plans | ${academyConfig.name}`,
  description: `Affordable chess academy membership plans at ${academyConfig.name}. Get access to video classes, daily tactical puzzles, and 1-on-1 private coaching sessions.`,
}

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const { payment } = await searchParams
  const user = await getCurrentUser()

  return (
    <div className="min-h-screen bg-background pt-12 pb-20">
      {payment === 'cancelled' && <p role="status" className="text-center">Checkout cancelled.</p>}
      <CoachingFees />
      <div id="membership"><PricingSection headingLevel="h1" user={user} /></div>
    </div>
  )
}
