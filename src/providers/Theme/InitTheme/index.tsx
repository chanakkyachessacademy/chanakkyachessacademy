import Script from 'next/script'
import React from 'react'
import { THEME_PRESETS } from '@/config/academy.config'

export const InitTheme: React.FC = () => {
  const presetsJSON = JSON.stringify(THEME_PRESETS)

  return (
    <Script
      dangerouslySetInnerHTML={{
        __html: `(function() {
          try {
            var theme = localStorage.getItem('payload-theme');
            if (!theme || (theme !== 'dark' && theme !== 'light')) {
              var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
              theme = prefersDark ? 'dark' : 'light';
            }
            document.documentElement.setAttribute('data-theme', theme);
            if (theme === 'dark') {
              document.documentElement.classList.add('dark');
              document.documentElement.classList.remove('light');
            } else {
              document.documentElement.classList.add('light');
              document.documentElement.classList.remove('dark');
            }

            var presets = ${presetsJSON};
            var preset = localStorage.getItem('academy-theme-preset');
            if (preset && presets[preset]) {
              var colors = presets[preset];
              document.documentElement.style.setProperty('--primary', colors.primary);
              document.documentElement.style.setProperty('--primary-foreground', colors.primaryForeground);
              document.documentElement.style.setProperty('--ring', colors.ring);
              document.documentElement.style.setProperty('--theme-hue-rotate', colors.hueRotate || '0deg');
            }
          } catch (e) {}
        })();`,
      }}
      id="theme-script"
      strategy="beforeInteractive"
    />
  )
}
