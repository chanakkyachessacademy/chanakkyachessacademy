import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { AcademyDisplay } from '@/lib/academy/branding'
import { cn } from '@/lib/utils'
import { academyConfig } from '@/config/academy.config'

interface Props {
  className?: string
  asLink?: boolean
  brand?: AcademyDisplay
}

export const Logo = ({ className, asLink = true, brand }: Props) => {
  const content = (
    <div className={cn("flex items-center gap-2 group", className)}>
      <div className="relative w-10 h-10 shrink-0 flex items-center justify-center bg-primary rounded-lg transform group-hover:rotate-12 transition-transform duration-300">
        <Image unoptimized src={brand?.logo || academyConfig.branding.logo} alt="" width={40} height={40} className="h-full w-full rounded-lg object-contain" />
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-heading font-bold text-base sm:text-lg leading-tight text-foreground">
          <span className="sm:hidden">{brand?.name ?? 'Chanakkya'}</span>
          <span className="hidden sm:inline">{brand?.name ?? academyConfig.shortName}</span>
        </span>
        <span className="truncate text-[10px] text-muted-foreground tracking-wider uppercase font-medium">
          <span className="sm:hidden">{brand?.name ? 'Academy' : 'Chess Academy'}</span>
          <span className="hidden sm:inline">{academyConfig.shortName.toLowerCase().includes('academy')
            ? academyConfig.contact.city === 'Your City' || academyConfig.contact.country === 'Your Country'
              ? 'Chess training'
              : `${academyConfig.contact.city}, ${academyConfig.contact.country}`
            : academyConfig.shortName.toLowerCase().includes('chess')
            ? 'Academy'
            : 'Chess Academy'}</span>
        </span>
      </div>
    </div>
  )

  if (!asLink) return content

  return (
    <Link href="/" className="no-underline" aria-label={brand?.name ?? academyConfig.name}>
      {content}
    </Link>
  )
}
