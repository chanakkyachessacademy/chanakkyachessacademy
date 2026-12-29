import { cache } from 'react'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { academyConfig, getActiveBrandColors } from '@/config/academy.config'

export type AcademyDisplay = { name: string; logo?: string }

function accent(hex?: string | null) {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null
  const channels = hex.slice(1).match(/../g)!.map((part) => parseInt(part, 16) / 255)
  const [r, g, b] = channels
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const delta = max - min, light = (max + min) / 2
  const hue = delta ? ((max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta) * 60 + 360) % 360 : 0
  const saturation = delta ? delta / (1 - Math.abs(2 * light - 1)) : 0
  const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  return { color: `${hue.toFixed(2)} ${(saturation * 100).toFixed(2)}% ${(light * 100).toFixed(2)}%`,
    foreground: luminance > 0.179 ? '0 0% 0%' : '0 0% 100%' }
}

export const academyBranding = cache(async () => {
  const settings = await getCachedGlobal('academy-branding', 1)().catch(() => null)
  const defaults = getActiveBrandColors()
  const dark = accent(settings?.darkAccent)
  const light = accent(settings?.lightAccent)
  const url = typeof settings?.logo === 'object' ? settings.logo?.url : null
  const logo = url && /^(\/(?!\/)|https:\/\/)/.test(url) ? url : undefined
  const host = settings?.canonicalHost
  const verifiedHost = host && (process.env.ACADEMY_VERIFIED_HOSTS ?? '').split(',').map((value) => value.trim()).includes(host) ? host : undefined
  return { display: settings?.displayName || logo ? { name: settings?.displayName || academyConfig.name, logo } : undefined,
    name: settings?.displayName || academyConfig.name, host: verifiedHost,
    colors: { ...defaults, primary: dark?.color ?? defaults.primary, primaryForeground: dark?.foreground ?? defaults.primaryForeground,
      ring: dark?.color ?? defaults.ring, primaryLight: light?.color ?? defaults.primaryLight, lightForeground: light?.foreground ?? '0 0% 100%' } }
})
