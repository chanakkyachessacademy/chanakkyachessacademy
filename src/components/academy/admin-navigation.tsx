import Link from 'next/link'

export const adminOperationLinks = [
  { href: '/admin/puzzle-library', label: 'Puzzle Library' },
  { href: '/admin/student-memberships', label: 'Student Memberships & Fees' },
  { href: '/admin/branch-schedules', label: 'Branch Schedules' },
  { href: '/admin/tournament-pairings', label: 'Tournament Pairings' },
  { href: '/admin/exhibitions', label: 'Simultaneous Exhibitions' },
  { href: '/admin/ai-tools', label: 'Admin AI Tools' },
]

export function AdminNavigation() {
  return (
    <nav aria-label="Academy operations" className="academy-admin-nav">
      {adminOperationLinks.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
      <div role="group" aria-label="Communications & Logs"><Link href="/admin/whatsapp-fee-reminders">WhatsApp Fee Reminders</Link></div>
      <Link prefetch={false} href="/management">Management dashboard</Link>
      <Link href="/">Academy Website</Link>
    </nav>
  )
}
