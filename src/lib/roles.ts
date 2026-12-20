import type { Role } from '../types/auth'

export function homePathFor(role: Role) {
  if (role === 'superhost') return '/superhost'
  if (role === 'co_host') return '/cohost'
  return '/guest'
}

export function roleLabel(role: Role) {
  if (role === 'superhost') return 'Superhost'
  if (role === 'co_host') return 'Co-host'
  return 'Guest'
}
