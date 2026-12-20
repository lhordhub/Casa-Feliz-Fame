import type { ShellNavItem } from '../components/DashboardShell'
import type { Role } from '../types/auth'

export function staffNav(role: Role): ShellNavItem[] {
  const base = role === 'superhost' ? '/superhost' : '/cohost'
  const items: ShellNavItem[] = [
    { to: base, label: 'Overview', end: true },
    { to: `${base}/bookings`, label: 'Bookings and payments' },
    { to: `${base}/scan`, label: 'Scan check-in' },
  ]
  if (role === 'superhost') items.push({ to: '/superhost/payment-accounts', label: 'Payment accounts' })
  return items
}
