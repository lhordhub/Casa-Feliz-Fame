import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { formatDateTime } from '../../lib/format'
import { fetchNotifications, markAllRead, markRead } from '../../services/notificationService'
import type { AppNotification } from '../../services/notificationService'

const POLL_MS = 30000

export default function NotificationBell() {
  const navigate = useNavigate()
  const [items, setItems] = useState<AppNotification[]>([])
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)

  const refresh = useCallback(() => {
    fetchNotifications().then(
      (rows) => {
        setItems(rows)
        setFailed(false)
      },
      () => setFailed(true),
    )
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, POLL_MS)
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (wrapper.current && !wrapper.current.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const unread = items.filter((item) => !item.read_at).length

  function handleSelect(item: AppNotification) {
    setOpen(false)
    if (!item.read_at) {
      setItems((current) => current.map((row) => (row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row)))
      void markRead([item.id])
    }
    if (item.link) navigate(item.link)
  }

  function handleMarkAll() {
    setItems((current) => current.map((row) => ({ ...row, read_at: row.read_at ?? new Date().toISOString() })))
    void markAllRead()
  }

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value)
          if (!open) refresh()
        }}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-champagne transition-colors hover:bg-champagne/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-charcoal px-1 text-[11px] font-medium text-ivory">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-4 top-16 z-30 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 rounded-2xl border border-champagne bg-white shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-champagne/60 px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={handleMarkAll} className="text-xs font-medium underline-offset-4 hover:underline">
                Mark all as read
              </button>
            )}
          </div>
          {failed && <p className="px-4 py-3 text-xs text-red-700">Could not refresh. Showing the last results.</p>}
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-charcoal/60">You are all caught up.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`flex w-full flex-col gap-0.5 border-b border-champagne/40 px-4 py-3 text-left transition-colors hover:bg-champagne/20 ${item.read_at ? '' : 'bg-eucalyptus/30'}`}
                  >
                    <span className="text-sm font-medium">{item.title}</span>
                    {item.body && <span className="text-xs text-charcoal/70">{item.body}</span>}
                    <span className="text-[11px] text-charcoal/50">{formatDateTime(item.created_at, 'Asia/Manila')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
