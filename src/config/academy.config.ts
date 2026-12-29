export type ThemePreset = 'gold' | 'emerald' | 'sapphire' | 'crimson' | 'amethyst' | 'cyan' | 'custom'

export interface BrandColors {
  primary: string           // HSL values without hsl() wrapper, e.g. "45 95% 55%"
  primaryForeground: string // HSL values without hsl() wrapper, e.g. "35 40% 15%"
  ring: string              // HSL values without hsl() wrapper
  primaryLight?: string     // High-contrast primary HSL for refined light mode
  hueRotate?: string        // CSS hue-rotate degree to harmonize 3D pieces with brand accent
}

export interface ThemePresetOption {
  id: Exclude<ThemePreset, 'custom'>
  name: string
  accentHex: string
  colors: BrandColors
}

export const THEME_PRESETS: Record<Exclude<ThemePreset, 'custom'>, BrandColors> = {
  gold: {
    primary: '43 96% 56%',
    primaryForeground: '35 45% 12%',
    ring: '43 96% 56%',
    primaryLight: '38 92% 40%',
    hueRotate: '0deg',
  },
  emerald: {
    primary: '152 76% 44%',
    primaryForeground: '0 0% 100%',
    ring: '152 76% 44%',
    primaryLight: '152 76% 36%',
    hueRotate: '109deg',
  },
  sapphire: {
    primary: '217 91% 60%',
    primaryForeground: '0 0% 100%',
    ring: '217 91% 60%',
    primaryLight: '217 91% 48%',
    hueRotate: '174deg',
  },
  crimson: {
    primary: '348 83% 58%',
    primaryForeground: '0 0% 100%',
    ring: '348 83% 58%',
    primaryLight: '348 83% 46%',
    hueRotate: '305deg',
  },
  amethyst: {
    primary: '268 85% 64%',
    primaryForeground: '0 0% 100%',
    ring: '268 85% 64%',
    primaryLight: '268 80% 48%',
    hueRotate: '225deg',
  },
  cyan: {
    primary: '189 94% 43%',
    primaryForeground: '189 95% 10%',
    ring: '189 94% 43%',
    primaryLight: '189 94% 35%',
    hueRotate: '146deg',
  },
}

export const THEME_PRESET_OPTIONS: ThemePresetOption[] = [
  { id: 'gold', name: 'Royal Gold', accentHex: '#f59e0b', colors: THEME_PRESETS.gold },
  { id: 'emerald', name: 'Emerald', accentHex: '#10b981', colors: THEME_PRESETS.emerald },
  { id: 'sapphire', name: 'Sapphire', accentHex: '#3b82f6', colors: THEME_PRESETS.sapphire },
  { id: 'crimson', name: 'Crimson', accentHex: '#ef4444', colors: THEME_PRESETS.crimson },
  { id: 'amethyst', name: 'Amethyst', accentHex: '#a855f7', colors: THEME_PRESETS.amethyst },
  { id: 'cyan', name: 'Cyan', accentHex: '#06b6d4', colors: THEME_PRESETS.cyan },
]

export interface AcademyConfig {
  /** Academy official full name */
  name: string
  /** Shorter name for mobile headers and compact views */
  shortName: string
  /** Tagline displayed in hero and meta descriptions */
  tagline: string

  /** Head coach / founder details */
  coach: {
    name: string
    title: string // e.g. "Chess Instructor & Founder", "FIDE Master (FM)", "Grandmaster (GM)"
    bio: string
    experience: string // e.g. "Online and in-person coaching"
    studentsCount: string // e.g. "Five branches"
    fideRating?: string // e.g. "2300+ FIDE Rating" or "FIDE Master"
    fideTitle?: string // e.g. "FIDE Master" or "FIDE Trainer"
  }

  /** Public reviews & ratings */
  rating: {
    score: number // e.g. 4.9
    reviews: number // e.g. 34
    label: string // e.g. "Chess instructor"
    platform: string // e.g. "Google Reviews"
  }

  /** Key Academy statistics */
  stats: {
    activeStudents: string // e.g. "500+"
    tournamentWins: string // e.g. "120+"
    fideRatedPlayers?: string // e.g. "50+"
  }

  /** About section text */
  about: {
    heading: string
    description: string
    highlights: string[]
  }

  /** Academy contact info */
  contact: {
    email: string
    phone: string
    whatsapp: string
    address: string
    city: string
    state: string
    country: string
    website: string
  }

  /** Social media links */
  social: {
    facebook: string
    twitter: string
    instagram: string
    linkedin: string
    youtube: string
  }

  /** Brand color preset or custom color values */
  theme: {
    preset: ThemePreset
    customColors?: BrandColors
    defaultBoardTheme: 'tournament' | 'wood' | 'slate' | 'ocean' | 'glass'
  }

  /** Logo & Favicon paths */
  branding: {
    logo: string
    logoDark: string
    favicon: string
  }
}

/**
 * ============================================================================
 * ACADEMY CENTRAL CONFIGURATION
 * ----------------------------------------------------------------------------
 * Edit ONLY this single file to customize the brand name, coach, contacts,
 * stats, colors, and logos for ANY chess academy deployment or demo.
 *
 * Changes here automatically cascade to all landing page sections,
 * navigation bars, dashboards, contact cards, SEO tags, and email notifications!
 * ============================================================================
 */
const clientDemo = process.env.NEXT_PUBLIC_CLIENT_DEMO === '1'
const academyName = clientDemo ? 'Your Chess Academy' : 'Chanakkya Chess Academy'

export const academyConfig: AcademyConfig = {
  name: academyName,
  shortName: clientDemo ? academyName : 'Chanakkya Chess',
  tagline: clientDemo
    ? 'Explore chess lessons, coach-led classes, and academy tournaments in this demo.'
    : 'Master Chess at Chanakkya Chess Academy with interactive lessons and practice games.',

  coach: {
    name: 'Ananchaperumal Pavanasam',
    title: 'Head Coach',
    bio: 'Ananchaperumal Pavanasam leads the coaching team at Chanakkya Chess Academy.',
    experience: 'Online and in-person coaching',
    studentsCount: 'Five branches',
    fideRating: 'FIDE Master',
    fideTitle: 'FIDE Master',
  },

  rating: {
    score: 4.9,
    reviews: 34,
    label: 'Chess instructor',
    platform: 'Google Reviews',
  },

  stats: {
    activeStudents: '500+',
    tournamentWins: '120+',
    fideRatedPlayers: '50+',
  },

  about: {
    heading: 'Cultivating Chess Champions Everywhere',
    description: `At ${academyName}, we believe that chess is more than just a game—it's a powerful catalyst for cognitive growth, discipline, and strategic thinking. Our mission is to nurture children and passionate enthusiasts with structured chess training, personalized mentorship, and tournament readiness.`,
    highlights: [
      'Personalized Training Plans',
      'Regular Tournament Exposure',
      'Advanced Tactical Analysis',
      'Psychological Preparation',
    ],
  },

  contact: {
    email: clientDemo ? 'info@academy-demo.example' : (process.env.NEXT_PUBLIC_ACADEMY_EMAIL || 'chanakkyachessacademy@gmail.com'),
    phone: '+91 96292 23331',
    whatsapp: '919629223331',
    address: 'Plot No. 10, Nagesan Chettiar Nagar, opposite Sabai Arch, Om Sakthi Kovil Street, Vadalur 607303',
    city: 'Vadalur',
    state: 'Tamil Nadu',
    country: 'India',
    website: clientDemo ? 'http://localhost:3105/' : (process.env.NEXT_PUBLIC_SERVER_URL || 'https://chanakkyachessacademy.vercel.app'),
  },

  social: { facebook: '', twitter: '', instagram: 'https://www.instagram.com/chanakkya_chess_academy/', linkedin: '', youtube: '' },

  theme: {
    // Choose preset: 'gold' | 'emerald' | 'sapphire' | 'crimson' | 'amethyst' | 'cyan' | 'custom'
    preset: 'gold',
    defaultBoardTheme: 'tournament',
  },

  branding: {
    logo: '/academy/0.webp',
    logoDark: '/academy/0.webp',
    favicon: '/academy/0-small.webp',
  },
}

/**
 * Resolves active brand colors based on academyConfig
 */
export function getActiveBrandColors(): BrandColors {
  if (academyConfig.theme.preset === 'custom' && academyConfig.theme.customColors) {
    return academyConfig.theme.customColors
  }
  return THEME_PRESETS[academyConfig.theme.preset as Exclude<ThemePreset, 'custom'>] || THEME_PRESETS.gold
}
