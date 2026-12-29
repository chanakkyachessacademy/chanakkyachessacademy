import { HeroSection } from "@/components/hero-section";
import { AchievementsScroller } from "@/components/achievements-scroller";
import { PlatformFeaturesSection } from "@/components/platform-features";
import { AboutSection } from "@/components/about-section";
import { LearningRoadmapSection } from "@/components/learning-roadmap";
import { CoachesSection } from "@/components/coaches-section";
import { WhyChooseUsSection } from "@/components/why-choose-us";
import { UpcomingEventsSection } from "@/components/upcoming-events";
import { TestimonialsSection } from "@/components/testimonials-section";
import { FaqSection } from "@/components/faq-section";
import { VipTrialCtaSection } from "@/components/vip-trial-cta";
import { ContactSection } from "@/components/contact-section";
import { PricingSection } from "@/components/pricing-section";
import { getCurrentUser } from "@/lib/auth";

import { DailyPuzzle } from "@/components/daily-puzzle";
import { fetchDailyPuzzle } from './fetchDailyPuzzle';
import { academyConfig } from "@/config/academy.config";
import { getServerSideURL } from "@/utilities/getURL";

export const revalidate = 600;

export default async function Page() {
  const [dailyPuzzle, user] = await Promise.all([
    fetchDailyPuzzle(),
    getCurrentUser(),
  ]);
  const siteUrl = getServerSideURL();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: academyConfig.name,
    alternateName: academyConfig.shortName,
    url: siteUrl,
    logo: `${siteUrl}${academyConfig.branding.logo}`,
    description: academyConfig.tagline,
    address: {
      '@type': 'PostalAddress',
      addressLocality: academyConfig.contact.city,
      addressCountry: academyConfig.contact.country,
    },
    founder: {
      '@type': 'Person',
      name: academyConfig.coach.name,
      jobTitle: academyConfig.coach.title,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: academyConfig.contact.phone,
      contactType: 'customer support',
      email: academyConfig.contact.email,
    },
    sameAs: [
      academyConfig.contact.website,
      academyConfig.social.youtube,
      academyConfig.social.facebook,
      academyConfig.social.instagram,
    ].filter(Boolean)
  }

  return (
    <main className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 1. Cinematic Hero Section with Dynamic Live Metrics */}
      <HeroSection />

      {/* 2. Hall of Fame Tournament Trophy Scroller */}
      <AchievementsScroller />

      {/* 3. Next-Gen Digital Platform Features (Stockfish 17, Puzzles, Arena, etc.) */}
      <PlatformFeaturesSection />

      {/* 4. About the Academy & Founder Vision */}
      <AboutSection />

      {/* 5. 4-Stage Progressive Grandmaster Learning Roadmap */}
      <LearningRoadmapSection />

      {/* 6. Flexible Membership & Per-Class Pricing with Monthly/Yearly Toggles */}
      <PricingSection user={user} />

      {/* 7. Interactive Daily Tactical Puzzle Challenge */}
      <DailyPuzzle puzzle={dailyPuzzle} />

      {/* 8. Why Choose Us & Direct Competitive Comparison */}
      <WhyChooseUsSection />

      {/* 9. Chief Coach Spotlight & FIDE Credentials */}
      <CoachesSection />

      {/* 10. Upcoming Tournaments & Masterclass Events */}
      <UpcomingEventsSection />

      {/* 11. Parent & Student Testimonials with Verified Google Reviews */}
      <TestimonialsSection />

      {/* 12. Frequently Asked Questions Accordion */}
      <FaqSection />

      {/* 13. High-Converting VIP Free Assessment Consultation Banner */}
      <VipTrialCtaSection />

      {/* 14. Contact & Academy Location Map */}
      <ContactSection />
    </main>
  );
}
