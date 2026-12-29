export type StaffPortal = 'coach' | 'admin' | 'management'

export function exhibitionPath(portal: StaffPortal, id?: string) {
  if (portal === 'management') return id ? '/management/exhibitions?event=' + encodeURIComponent(id) : '/management/exhibitions'
  if (portal === 'admin') return id ? `/admin/exhibitions?event=${encodeURIComponent(id)}` : '/admin/exhibitions'
  return id ? `/coach/exhibitions/${encodeURIComponent(id)}` : '/coach/exhibitions'
}
