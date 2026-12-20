import type { Booking } from '../types/booking'

const WINDOW_MS = 24 * 60 * 60 * 1000

export type CancelState = 'hidden' | 'closed' | 'open'

export function cancelDeadline(createdAt: string) {
  return new Date(Date.parse(createdAt) + WINDOW_MS)
}

export function needsRefundDetails(booking: Booking) {
  return (
    booking.payment_method === 'online' &&
    (booking.payment_status === 'paid' || booking.payment_status === 'submitted')
  )
}

export function cancelState(booking: Booking, nowMs: number): CancelState {
  if (booking.status !== 'pending' && booking.status !== 'approved') return 'hidden'
  if (booking.payment_method === 'onsite' && booking.payment_status === 'paid') return 'hidden'
  return nowMs <= cancelDeadline(booking.created_at).getTime() ? 'open' : 'closed'
}
