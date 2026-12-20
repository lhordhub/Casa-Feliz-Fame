import { one } from './relations'
import type { StaffBooking } from '../types/booking'

export interface Overview {
  awaitingApproval: StaffBooking[]
  paymentsToVerify: StaffBooking[]
  arrivingToday: StaffBooking[]
  inHouse: StaffBooking[]
  departingToday: StaffBooking[]
  openRefunds: StaffBooking[]
  upcoming: number
  collectedThisMonth: number
}

function monthOf(iso: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit' }).format(new Date(iso))
  } catch {
    return iso.slice(0, 7)
  }
}

export function computeOverview(bookings: StaffBooking[], today: string, timeZone: string): Overview {
  const month = today.slice(0, 7)
  let collected = 0

  for (const booking of bookings) {
    for (const payment of booking.payments) {
      if (payment.status === 'verified' && payment.reviewed_at && monthOf(payment.reviewed_at, timeZone) === month) {
        collected += Number(payment.amount)
      }
    }
  }

  const open = (booking: StaffBooking) => ['pending', 'approved', 'checked_in'].includes(booking.status)

  return {
    awaitingApproval: bookings.filter((b) => b.status === 'pending'),
    paymentsToVerify: bookings.filter((b) => open(b) && b.payments.some((p) => p.status === 'submitted')),
    arrivingToday: bookings.filter((b) => b.status === 'approved' && b.check_in === today),
    inHouse: bookings.filter((b) => b.status === 'checked_in'),
    departingToday: bookings.filter((b) => b.status === 'checked_in' && b.check_out <= today),
    openRefunds: bookings.filter((b) => {
      const refund = one(b.refund_requests)
      return refund !== null && (refund.status === 'requested' || refund.status === 'processing')
    }),
    upcoming: bookings.filter((b) => b.status === 'approved' && b.check_in > today).length,
    collectedThisMonth: collected,
  }
}
