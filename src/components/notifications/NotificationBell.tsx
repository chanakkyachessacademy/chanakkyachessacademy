'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Bell,
  Calendar,
  MessageSquare,
  Trophy,
  Zap,
  CreditCard,
  BookOpen,
  Star,
  X,
} from 'lucide-react'
import Link from 'next/link'

interface Notification {
  id: string
  type: string
  message: string
  link?: string
  isRead: boolean
  createdAt: string
}

const typeIcons: Record<string, React.ElementType> = {
  attendance: Calendar,
  'game-review': MessageSquare,
  tournament: Trophy,
  puzzle: Zap,
  payment: CreditCard,
  course: BookOpen,
  achievement: Star,
  general: Bell,
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export function NotificationBell({ userId }: { userId: string }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const pendingReads = useRef(new Set<string>())
  const [failedReads, setFailedReads] = useState<Notification[]>([])

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const fetchNotifications = async () => {
    if (!userId) return
    setLoading(true)
    try {
      const res = await fetch(
        `/api/notifications?where[user][equals]=${userId}&sort=-createdAt&limit=15&depth=0`,
      )
      if (res.ok) {
        const data = await res.json()
        setNotifications((data.docs || []).map((item: Notification) => pendingReads.current.has(item.id) ? { ...item, isRead: true } : item))
      }
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 60000)
    return () => clearInterval(interval)
  }, [userId])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const markRead = async (notification: Notification) => {
    if (notification.isRead || pendingReads.current.has(notification.id)) return
    pendingReads.current.add(notification.id)
    setFailedReads(previous => previous.filter(item => item.id !== notification.id))
    setNotifications(previous => previous.map(item => item.id === notification.id ? { ...item, isRead: true } : item))
    const result = await fetch(`/api/notifications/${notification.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isRead: true }),
      keepalive: true,
    }).catch(() => null)
    pendingReads.current.delete(notification.id)
    if (!result?.ok) {
      setNotifications(previous => previous.map(item => item.id === notification.id ? { ...item, isRead: false } : item))
      setFailedReads(previous => [...previous, notification])
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold leading-none px-1">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-black/10 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <span className="font-semibold text-sm text-foreground">Notifications</span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button onClick={() => void Promise.all(notifications.map(markRead))} className="text-xs text-primary hover:underline">
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="p-0.5 rounded text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {failedReads.length > 0 && (
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs">
              <p role="status">Could not mark some notifications as read.</p>
              <button type="button" className="font-semibold underline" onClick={() => void Promise.all(failedReads.map(markRead))}>Retry</button>
            </div>
          )}

          {/* Body */}
          <div className="max-h-96 overflow-y-auto divide-y divide-border">
            {loading && notifications.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="py-10 text-center">
                <Bell className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const Icon = typeIcons[notif.type] || Bell
                const inner = (
                  <div
                    className={`flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors ${
                      !notif.isRead ? 'bg-primary/5' : ''
                    }`}
                  >
                    <div
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                        !notif.isRead
                          ? 'bg-primary/15 text-primary'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground leading-snug">{notif.message}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{timeAgo(notif.createdAt)}</p>
                    </div>
                    {!notif.isRead && (
                      <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-1.5" />
                    )}
                  </div>
                )

                return notif.link ? (
                  <Link key={notif.id} href={notif.link} onClick={() => {
                    void markRead(notif)
                    setOpen(false)
                  }}>
                    {inner}
                  </Link>
                ) : (
                  <div key={notif.id}>{inner}</div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
