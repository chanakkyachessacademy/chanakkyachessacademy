import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { AcademyDisplay } from '@/lib/academy/branding'
import { Trophy } from 'lucide-react'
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
        {brand?.logo ? <Image unoptimized src={brand.logo} alt="" width={40} height={40} className="h-auto w-full max-h-10 rounded-lg object-contain" />
          : <Trophy className="text-primary-foreground w-6 h-6" />}
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-heading font-bold text-lg leading-tight text-foreground">
          {brand?.name ?? academyConfig.shortName}
        </span>
        <span className="truncate text-[10px] text-muted-foreground tracking-wider uppercase font-medium">
          {academyConfig.shortName.toLowerCase().includes('academy')
            ? academyConfig.contact.city === 'Your City' || academyConfig.contact.country === 'Your Country'
              ? 'Chess training'
              : `${academyConfig.contact.city}, ${academyConfig.contact.country}`
            : academyConfig.shortName.toLowerCase().includes('chess')
            ? 'Academy'
            : 'Chess Academy'}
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
