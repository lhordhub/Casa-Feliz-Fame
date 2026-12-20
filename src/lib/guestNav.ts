import type { ShellNavItem } from '../components/DashboardShell'

export const GUEST_NAV: ShellNavItem[] = [
  { to: '/guest', label: 'My bookings', end: true },
  { to: '/guest/profile', label: 'Profile' },
  { to: '/property', label: 'The property' },
]
