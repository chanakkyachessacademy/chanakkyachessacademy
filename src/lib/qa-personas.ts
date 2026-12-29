export interface LocalTestPersona {
  role: 'student' | 'coach' | 'admin' | 'free'
  title: string
  name: string
  email: string
  password: string
  badge: string
  route: string
}

export const localTestPersonas: LocalTestPersona[] = [
  {
    role: 'student',
    title: 'Premium Student',
    name: 'Aarav Mehta',
    email: 'student@yourchessacademy.com',
    password: 'DemoStudent@2026',
    badge: 'Advanced Plan',
    route: '/dashboard',
  },
  {
    role: 'coach',
    title: 'Head Coach',
    name: 'Your Head Coach',
    email: 'coach@yourchessacademy.com',
    password: 'DemoCoach@2026',
    badge: 'Coach Portal',
    route: '/coach',
  },
  {
    role: 'admin',
    title: 'Academy Admin',
    name: 'Academy Director',
    email: 'admin@yourchessacademy.com',
    password: 'DemoAdmin@2026',
    badge: 'Admin Panel',
    route: '/admin',
  },
  {
    role: 'free',
    title: 'Free Tier Student',
    name: 'Rohan Kapoor',
    email: 'free@yourchessacademy.com',
    password: 'DemoStudent@2026',
    badge: 'Paywall Gated',
    route: '/plans',
  },
]
