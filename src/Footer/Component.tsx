import React from 'react'
import Link from 'next/link'
import {
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  Award,
} from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { Logo } from '@/components/Logo/Logo'
import { getCachedGlobal } from '@/utilities/getGlobals'
import type { Footer as FooterType } from '@/payload-types'
import { CMSLink } from '@/components/Link'
import { academyConfig } from '@/config/academy.config'
import { ThemeToggle } from '@/components/theme-toggle'
import { ThemePresetPicker } from '@/components/theme-preset-picker'
import type { AcademyDisplay } from '@/lib/academy/branding'

export async function Footer({ brand }: { brand?: AcademyDisplay }) {
  const footerData: FooterType = await getCachedGlobal('footer', 1)()

  const cmsSections = footerData?.sections || []
  const socialLinks = footerData?.socialLinks || {}
  const cmsBottomLinks = footerData?.bottomLinks || []
  const isLegacyBranding = (val: string) =>
    /chess school|your chess academy|maheswaran/i.test(val)
  const rawDescription = footerData?.description || ''
  const description =
    rawDescription && !isLegacyBranding(rawDescription)
      ? rawDescription
      : academyConfig.about.description ||
        'Empowering the next generation of chess masters through expert guidance and strategic excellence.'
  const rawCopyright = footerData?.copyrightText || ''
  const copyrightText =
    rawCopyright && !isLegacyBranding(rawCopyright)
      ? rawCopyright
      : `© ${new Date().getFullYear()} ${brand?.name ?? academyConfig.name}. All rights reserved.`

  // Default fallback navigation sections
  const defaultSections = [
    {
      title: 'Quick Links',
      links: [
        { label: 'Home', url: '/' },
        { label: 'Video Classes', url: '/video-classes' },
        { label: 'Coaching Plans', url: '/plans' },
        { label: 'Student Achievements', url: '/achievements' },
        { label: 'Articles & Insights', url: '/posts' },
        { label: 'Contact & Admissions', url: '/contact' },
      ],
    },
    {
      title: 'Chess Tools & Training',
      links: [
        { label: 'Daily Puzzle & Tactics', url: '/puzzles' },
        { label: 'Live 1v1 Chess Sparring', url: '/play' },
        { label: 'Board Editor & Analysis', url: '/fen-converter' },
        { label: 'Attendance Portal', url: '/attendance' },
      ],
    },
  ]

  const defaultBottomLinks = [
    { label: 'Terms of Service', url: '/terms' },
    { label: 'Privacy Policy', url: '/privacy' },
    { label: 'Refund Policy', url: '/refund-policy' },
    { label: 'Student Login', url: '/login' },
    { label: 'Join Academy', url: '/register' },
  ]

  return (
    <footer className="bg-secondary/30 border-t border-border/40 pt-8 pb-5">
      <div className="container px-4 md:px-6 mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
          {/* Column 1: Academy Branding & Mission */}
          <div className="space-y-4">
            <Logo brand={brand} />
            <p className="text-muted-foreground text-sm leading-relaxed">
              {description}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
              <Award className="w-4 h-4 text-primary shrink-0" />
              <span>Head Coach: {academyConfig.coach.title} {academyConfig.coach.name}</span>
            </div>
          </div>

          {/* Column 2 & 3: Navigation Links (from CMS or Default) */}
          {cmsSections.length >= 2 ? (
            cmsSections.map((section, idx) => (
              <div key={idx} className="space-y-4">
                <h4 className="font-heading font-semibold text-base text-foreground tracking-wide">
                  {section.title}
                </h4>
                <ul className="space-y-2.5 text-sm text-muted-foreground">
                  {section.links?.map((linkItem, linkIdx) => (
                    <li key={linkIdx}>
                      <CMSLink
                        {...linkItem.link}
                        className="hover:text-primary transition-colors inline-flex min-h-11 items-center sm:min-h-7"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            defaultSections.map((sec, idx) => (
              <div key={idx} className="space-y-4">
                <h4 className="font-heading font-semibold text-base text-foreground tracking-wide">
                  {sec.title}
                </h4>
                <ul className="space-y-2.5 text-sm text-muted-foreground">
                  {sec.links.map((item, i) => (
                    <li key={i}>
                      <Link
                        href={item.url}
                        className="hover:text-primary transition-colors inline-flex min-h-11 items-center sm:min-h-7"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}

          {/* Column 4: Connect & Contact */}
          <div className="space-y-4">
            <h4 className="font-heading font-semibold text-base text-foreground tracking-wide">
              Connect & Reach Us
            </h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {academyConfig.contact.email && (
                <li>
                  <a
                    href={`mailto:${academyConfig.contact.email}`}
                    className="flex items-center gap-2.5 hover:text-primary transition-colors group"
                  >
                    <Mail className="w-4 h-4 text-primary shrink-0 group-hover:scale-110 transition-transform" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{academyConfig.contact.email}</span>
                  </a>
                </li>
              )}
              {academyConfig.contact.phone && (
                <li>
                  <a
                    href={`https://wa.me/${academyConfig.contact.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 hover:text-primary transition-colors group"
                  >
                    <Phone className="w-4 h-4 text-primary shrink-0 group-hover:scale-110 transition-transform" />
                    <span>{academyConfig.contact.phone}</span>
                  </a>
                </li>
              )}
              {academyConfig.contact.city && (
                <li className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    {academyConfig.contact.city}, {academyConfig.contact.country}
                  </span>
                </li>
              )}
            </ul>

            {/* Social Icons */}
            <div className="pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 block mb-3">
                Social & Messaging
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {academyConfig.contact.whatsapp && (
                  <a
                    href={`https://wa.me/${academyConfig.contact.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="bg-secondary/60 hover:bg-emerald-600 hover:text-white text-muted-foreground p-2.5 rounded-full transition-all duration-200"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
                {(socialLinks.youtube || academyConfig.social.youtube) && (
                  <a
                    href={socialLinks.youtube || academyConfig.social.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="bg-secondary/60 hover:bg-red-600 hover:text-white text-muted-foreground p-2.5 rounded-full transition-all duration-200"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>
                )}
                {(socialLinks.instagram || academyConfig.social.instagram) && (
                  <a
                    href={socialLinks.instagram || academyConfig.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="bg-secondary/60 hover:bg-pink-600 hover:text-white text-muted-foreground p-2.5 rounded-full transition-all duration-200"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
                {(socialLinks.facebook || academyConfig.social.facebook) && (
                  <a
                    href={socialLinks.facebook || academyConfig.social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="bg-secondary/60 hover:bg-blue-600 hover:text-white text-muted-foreground p-2.5 rounded-full transition-all duration-200"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
                {(socialLinks.twitter || academyConfig.social.twitter) && (
                  <a
                    href={socialLinks.twitter || academyConfig.social.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Twitter"
                    className="bg-secondary/60 hover:bg-sky-500 hover:text-white text-muted-foreground p-2.5 rounded-full transition-all duration-200"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                )}
                <a
                  href={`mailto:${academyConfig.contact.email}`}
                  aria-label="Email"
                  className="bg-secondary/60 hover:bg-primary hover:text-primary-foreground text-muted-foreground p-2.5 rounded-full transition-all duration-200"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <Separator className="bg-border/40 mb-8" />

        {/* Bottom Legal, Links & Theme Toolbar (Non-collapsing, responsive layout) */}
        <div className="space-y-6">
          {/* Row 1: Legal and Policy Navigation */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 text-xs text-muted-foreground">
            {cmsBottomLinks.length > 0
              ? cmsBottomLinks.map((linkItem, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span className="text-muted-foreground/30 select-none">•</span>}
                    <CMSLink
                      {...linkItem.link}
                      className="hover:text-primary transition-colors font-medium"
                    />
                  </React.Fragment>
                ))
              : defaultBottomLinks.map((item, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span className="text-muted-foreground/30 select-none">•</span>}
                    <Link
                      href={item.url}
                      className="hover:text-primary transition-colors font-medium"
                    >
                      {item.label}
                    </Link>
                  </React.Fragment>
                ))}
          </div>

          {/* Row 2: Copyright & Dedicated Theme Controller */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-muted-foreground pt-4 border-t border-border/20">
            <p className="text-center sm:text-left">{copyrightText}</p>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[11px] font-medium text-muted-foreground select-none">Accent:</span>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 border border-border/60 shadow-xs">
                <ThemePresetPicker compact />
                <Separator orientation="vertical" className="h-4 bg-border/60 mx-0.5" />
                <ThemeToggle size="sm" className="h-6 w-6" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
