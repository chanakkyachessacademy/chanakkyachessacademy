import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import type { ReactNode } from 'react'
import { Toaster } from 'sonner'
import { academyBranding } from '@/lib/academy/branding'
import { Providers } from '@/providers'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { cn } from '@/utilities/ui'

export function AcademyDocument({
  children,
  brandColors,
}: {
  children: ReactNode
  brandColors: Awaited<ReturnType<typeof academyBranding>>['colors']
}) {
  return (
    <html className={cn(GeistSans.variable, GeistMono.variable, 'dark')} data-theme="dark" lang="en" suppressHydrationWarning>
      <head>
        <InitTheme />
        <link href="/favicon.ico" rel="icon" sizes="32x32" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
        {/* Centralized Academy Brand Variables (from academy.config.ts) */}
        <style
          id="academy-brand-theme"
          dangerouslySetInnerHTML={{
            __html: `
              :root, [data-theme='dark'] {
                --primary: ${brandColors.primary};
                --primary-foreground: ${brandColors.primaryForeground};
                --ring: ${brandColors.ring};
              }
              [data-theme='light'] {
                --primary: ${brandColors.primaryLight || '38 92% 40%'};
                --primary-foreground: ${brandColors.lightForeground};
                --ring: ${brandColors.primaryLight || '38 92% 40%'};
              }
            `,
          }}
        />
      </head>
      <body>
        <Providers>
          <Toaster />
          {children}
        </Providers>
      </body>
    </html>
  )
}

