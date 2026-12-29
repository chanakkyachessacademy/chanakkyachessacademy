'use client'
import Link from 'next/link'
import { useActionState, useEffect, useState, useRef, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import {
  BookOpen,
  ClipboardList,
  Building2,
  Layers,
  CalendarDays,
  Trophy,
  Sparkles,
  MessageCircle,
  Swords,
  BadgeCheck,
  Puzzle,
  LayoutDashboard,
  GraduationCap,
  Users,
  Mail,
  Wallet,
  CalendarCheck,
  Settings,
  PanelLeft,
  Menu,
  Search,
  X,
  ExternalLink,
} from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { PortalSignOut } from '@/components/auth/portal-sign-out'
import { manage } from './actions'
import { toast } from 'sonner'

const groups = {
  Workspace: { Overview: LayoutDashboard, Inquiries: Mail },
  Academy: {
    Students: GraduationCap,
    Coaches: Users,
    Branches: Building2,
    Batches: Layers,
    Courses: BookOpen,
    Quizzes: ClipboardList,
    Certificates: BadgeCheck,
    'Branch schedules': CalendarDays,
    Attendance: CalendarCheck,
  },
  Billing: {
    'Student memberships': BadgeCheck,
    Fees: Wallet,
    'WhatsApp fee reminders': MessageCircle,
  },
  Chess: {
    'Tournament pairings': Trophy,
    Exhibitions: Swords,
    'Puzzle library': Puzzle,
    'AI tools': Sparkles,
  },
  Settings: { Account: Settings },
}
const pages = Object.entries(groups).flatMap(([group, entries]) =>
  Object.entries(entries).map(([label, Icon]) => ({
    group,
    label,
    Icon,
    href:
      '/management' + (label === 'Overview' ? '' : '/' + label.toLowerCase().replaceAll(' ', '-')),
  })),
)
export function Shell({ children, brand }: { children: ReactNode; brand: string }) {
  const path = usePathname()
  const [small, toggle] = useState(false)
  const [open, show] = useState(false)
  const [query, setQuery] = useState('')
  const menu = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const current = pages.find((p) => p.href === path)
  const matches = pages.filter((p) =>
    (p.group + ' ' + p.label).toLowerCase().includes(query.trim().toLowerCase()),
  )
  useEffect(() => {
    if (open) search.current?.focus()
  }, [open])
  return (
    <div
      className={'mg ' + (small ? 'compact ' : '') + (open ? 'expanded' : '')}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          show(false)
          menu.current?.focus()
        }
      }}
    >
      {open && (
        <button className="mg-shade" aria-label="Close navigation" onClick={() => show(false)} />
      )}
      <aside id="mg-sidebar">
        <header>
          <span className="crest">♞</span>
          <strong>{brand}</strong>
          <button
            aria-label={small ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => {
              setQuery('')
              toggle(!small)
            }}
          >
            <PanelLeft size={18} />
          </button>
        </header>
        <div className="mg-find">
          <Search size={17} />
          <input
            ref={search}
            type="search"
            aria-label="Find a page"
            placeholder="Find a page…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches.length) window.location.assign(matches[0].href)
            }}
          />
        </div>
        <nav aria-label="Management">
          {Object.keys(groups).map((group) => {
            const items = matches.filter((p) => p.group === group)
            return items.length ? (
              <div key={group}>
                <span className="mg-group">{group}</span>
                {items.map(({ label, Icon, href }) => (
                  <a
                    key={href}
                    href={href}
                    title={label}
                    aria-current={path === href ? 'page' : undefined}
                    aria-label={label}
                  >
                    <Icon size={18} />
                    <span>{label}</span>
                  </a>
                ))}
              </div>
            ) : null
          })}
          {!matches.length && <div>No matching pages</div>}
        </nav>
        <Link prefetch={false} href="/admin" aria-label="Payload CMS" title="Payload CMS">
          <ExternalLink size={18} /> <span>Payload CMS</span>
        </Link>
      </aside>
      <main>
        <header>
          <button
            ref={menu}
            className="mobile"
            onClick={() => show(!open)}
            aria-controls="mg-sidebar"
            aria-expanded={open}
            aria-label="Menu"
          >
            {open ? <X /> : <Menu />}
          </button>
          <strong>
            <span className="mg-parent">Academy management　/　</span>
            {current?.label}
          </strong>
          <ThemeToggle />
          <PortalSignOut />
        </header>
        {children}
      </main>
    </div>
  )
}

export function Action({
  operation,
  id,
  version,
  label,
  children,
  confirmText,
}: {
  operation: string
  id?: string
  version?: string
  label: string
  children?: ReactNode
  confirmText?: string
}) {
  const [result, submit, pending] = useActionState(manage, '')
  useEffect(() => {
    if (result === 'Saved') toast.success('Saved')
  }, [result])
  return (
    <form
      key={version}
      aria-busy={pending}
      action={submit}
      onSubmit={(event) => {
        const busy = event.currentTarget
          .closest('section')
          ?.querySelector('.roster-editor form[aria-busy="true"]')
        if (busy || (confirmText && !window.confirm(confirmText))) event.preventDefault()
      }}
    >
      <input type="hidden" name="operation" value={operation} />
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="version" value={version || ''} />
      {children}
      <button className="act" disabled={pending}>
        {pending ? 'Saving…' : label}
      </button>
      {result && result !== 'Saved' && <span role="alert">{result}</span>}
    </form>
  )
}
