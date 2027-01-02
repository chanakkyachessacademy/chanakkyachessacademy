export const portalHome = {
  admin: '/management',
  coach: '/coach',
  student: '/dashboard',
} as const

export type Portal = keyof typeof portalHome

export const portalAccessMessage = 'This page is available to a different account role.'

export function isAdminOperationPath(pathname: string) {
  return /^\/admin\/(?:branch-schedules|tournament-pairings|exhibitions|ai-tools|whatsapp-fee-reminders|student-memberships)\/?$/.test(pathname)
}

export function getPortal(user: { roles?: readonly string[] | null } | null | undefined): Portal | null {
  if (user?.roles?.includes('admin')) return 'admin'
  if (user?.roles?.includes('coach')) return 'coach'
  if (user?.roles?.includes('user')) return 'student'
  return null
}

export function dashboardFor(user: Parameters<typeof getPortal>[0]) {
  const portal = getPortal(user)
  return portal ? portalHome[portal] : '/no-access'
}

export function safePortalReturn(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null
  const rawPath = value.split(/[?#]/, 1)[0]
  if (/[\\\x00-\x20\x7f]/.test(value) || /%(?:2f|5c|25)/i.test(rawPath)) return null
  const target = new URL(value, 'https://academy.invalid')
  if (target.origin !== 'https://academy.invalid') return null
  return target
}

export function signInDestination(user: Parameters<typeof getPortal>[0], requested: unknown) {
  const portal = getPortal(user)
  if (!portal) return '/no-access'
  const target = safePortalReturn(requested)
  if (!target) return portalHome[portal]
  const { pathname, search } = target
  const studentAlias = /^\/(attendance|classrooms|quizzes|book-session|fees|guardian)(?:\/|$)/.test(pathname)
  if (/^\/classrooms(?:\/[a-f0-9]{24})?\/?$/i.test(pathname) && portal !== 'student') {
    if (portal === 'coach') return `/coach${pathname}${search}`
    const id = pathname.split('/')[2]
    return id ? `/admin/collections/classrooms/${id}` : '/admin/collections/classrooms'
  }
  if (studentAlias && portal === 'student') return `/dashboard${pathname}${search}`
  if (pathname === '/attendance' && portal === 'coach') return '/coach/attendance'
  if (pathname === '/attendance' && portal === 'admin') return '/admin/collections/attendance-sessions'
  const destination = pathname + search + target.hash
  if (portal === 'student' && pathname === '/resources') return destination
  const targetPortal = /^\/admin(?:\/|$)/.test(pathname) ? 'admin' : (Object.keys(portalHome) as Portal[]).find((key) =>
    pathname === portalHome[key] || pathname.startsWith(`${portalHome[key]}/`),
  )
  if (targetPortal && targetPortal !== portal) return `${portalHome[portal]}?access=role`
  if (pathname === '/coach/sign-in' || /^\/admin\/(?:login|logout|unauthorized|create-first-user)(?:\/|$)/.test(pathname)) {
    return portalHome[portal]
  }
  if (targetPortal || /^\/play\/simuls\/[a-f0-9]{24}\/[a-f0-9]{24}$/i.test(pathname)) return destination
  if (pathname === '/plans' || pathname === '/games/external' || /^\/video-classes(?:\/[a-f0-9]{24})?\/?$/i.test(pathname)) return destination
  if (pathname === '/' && target.hash === '#pricing') return destination
  if (portal === 'student' && /^\/tournaments\/[^/]+\/?$/.test(pathname)) return destination
  return portalHome[portal]
}
