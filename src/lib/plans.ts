import type { OneOnOneSession } from '@/payload-types'
export type BillingCycle = 'monthly' | 'yearly'

export type Plan = {
  id: string
  name: string
  description: string
  price: number // Default yearly price for backward compatibility
  monthlyPrice: number
  yearlyPrice: number
  features: string[]
  limitsSummary: string
  popular?: boolean
}

export const plans: Plan[] = [
  {
    id: 'beginner',
    name: 'Beginner',
    description: 'Pawn to King',
    price: 499,
    monthlyPrice: 99,
    yearlyPrice: 499,
    features: [
      'Basic Video Lessons & Tactics',
      'Daily Tactical Chess Puzzles',
      'Full Access to Beginner Courses',
      'Community Matchmaking & P2P Play',
    ],
    limitsSummary: 'Access limited to Beginner tier video classes & courses',
  },
  {
    id: 'intermediate',
    name: 'Intermediate',
    description: 'Tactical Mastery',
    price: 999,
    monthlyPrice: 199,
    yearlyPrice: 999,
    features: [
      'Everything in Beginner',
      'Advanced Tactics & Calculation Drills',
      'Weekly Live Group Sessions & Webinars',
      'Access to Intermediate & Beginner Courses',
      'Opening Theory & Middle-Game Strategies',
    ],
    limitsSummary: 'Access to Beginner & Intermediate tier video classes and group sessions',
    popular: true,
  },
  {
    id: 'advanced',
    name: 'Advanced',
    description: 'Grandmaster Path',
    price: 1999,
    monthlyPrice: 399,
    yearlyPrice: 1999,
    features: [
      'Everything in Intermediate',
      '1-on-1 Personalized Coaching Session Credit',
      'Full Access to All 500+ Video Classes & Courses',
      'Comprehensive Game Analysis & Blunder Reports',
      'Priority Coach Review & Study Plan Guidance',
    ],
    limitsSummary: 'Unrestricted full access across all academy materials & coaching priority',
  },
]

export type SessionPricing = {
  id: OneOnOneSession['sessionType']
  name: string
  durationMins: number
  price: number
  description: string
  badge?: string
  popular?: boolean
}

export const sessionPricings: SessionPricing[] = [
  {
    id: 'personalized_coaching',
    name: 'Personalized 1-on-1 Coaching',
    durationMins: 60,
    price: 499,
    description: 'Tailored 1-on-1 coaching on ANY chess topic — openings, middlegame strategy, tactical calculation, endgame mastery, tournament prep, or game analysis.',
    popular: true,
    badge: 'Most Popular',
  },
  {
    id: 'tactics_review',
    name: 'Quick Focus Session',
    durationMins: 30,
    price: 299,
    description: 'Rapid 30-min targeted session for specific opening questions, tactical checkup, or rapid problem solving.',
  },
  {
    id: 'deep_dive',
    name: 'Deep-Dive Masterclass',
    durationMins: 90,
    price: 799,
    description: 'Intensive 90-min comprehensive training session with sparring, deep calculation drills, and tailored study plan.',
  },
  {
    id: 'bundle_4',
    name: 'Monthly 4-Session Pack',
    durationMins: 240,
    price: 1699,
    description: 'Four 60-minute private 1-on-1 masterclasses across the month on any chess topics. Save ₹297.',
    badge: 'Best Value',
  },
]
