import type { ShellNavItem } from '../components/DashboardShell'
import type { Role } from '../types/auth'

export function staffNav(role: Role): ShellNavItem[] {
  const base = role === 'superhost' ? '/superhost' : '/cohost'
  const items: ShellNavItem[] = [
    { to: base, label: 'Overview', end: true },
    { to: `${base}/bookings`, label: 'Bookings and payments' },
    { to: `${base}/scan`, label: 'Scan check-in' },
  ]
  if (role === 'superhost') {
    items.push(
      { to: '/superhost/revenue', label: 'Revenue' },
      { to: '/superhost/reviews', label: 'Reviews' },
      { to: '/superhost/property', label: 'Property' },
      { to: '/superhost/availability', label: 'Availability' },
      { to: '/superhost/cohosts', label: 'Co-hosts' },
      { to: '/superhost/payment-accounts', label: 'Payment accounts' },
      { to: '/superhost/emails', label: 'Emails' },
    )
  }
  items.push({ to: `${base}/settings`, label: 'Settings' })
  return items
}
