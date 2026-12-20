import { useCallback, useState } from 'react'
import DashboardShell from '../../components/DashboardShell'
import StaffBookingCard from '../../components/payment/StaffBookingCard'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import { useAuth } from '../../context/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { staffNav } from '../../lib/staffNav'
import { fetchStaffBookings } from '../../services/paymentService'
import { one } from '../../lib/relations'
import type { StaffBooking } from '../../types/booking'

type Filter = 'action' | 'pending' | 'payments' | 'refunds' | 'all'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'action', label: 'Needs action' },
  { value: 'pending', label: 'Awaiting approval' },
  { value: 'payments', label: 'Payments to verify' },
  { value: 'refunds', label: 'Refunds' },
  { value: 'all', label: 'All bookings' },
]

function needsApproval(booking: StaffBooking) {
  return booking.status === 'pending'
}

function needsPaymentReview(booking: StaffBooking) {
  return booking.payments.some((payment) => payment.status === 'submitted')
}

function needsRefund(booking: StaffBooking) {
  const refund = one(booking.refund_requests)
  return refund !== null && (refund.status === 'requested' || refund.status === 'processing')
}

function needsCheckout(booking: StaffBooking) {
  return booking.status === 'checked_in'
}

function needsOnsite(booking: StaffBooking) {
  return booking.payment_method === 'onsite' && booking.status === 'approved' && booking.payment_status === 'unpaid'
}

function matches(booking: StaffBooking, filter: Filter) {
  if (filter === 'all') return true
  if (filter === 'pending') return needsApproval(booking)
  if (filter === 'payments') return needsPaymentReview(booking)
  if (filter === 'refunds') return needsRefund(booking)
  return needsApproval(booking) || needsPaymentReview(booking) || needsOnsite(booking) || needsRefund(booking) || needsCheckout(booking)
}

function List({ bookings, onChanged }: { bookings: StaffBooking[]; onChanged: () => void }) {
  const [filter, setFilter] = useState<Filter>('action')
  const visible = bookings.filter((booking) => matches(booking, filter))

  return (
    <>
      <div role="tablist" aria-label="Filter bookings" className="flex flex-wrap gap-2">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-full px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${
              filter === value ? 'bg-charcoal text-ivory' : 'border border-champagne hover:bg-champagne/30'
            }`}
          >
            {label}
            {value !== 'all' && ` (${bookings.filter((booking) => matches(booking, value)).length})`}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-champagne p-10 text-center text-sm text-charcoal/70">
          Nothing here right now.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {visible.map((booking) => (
            <li key={booking.id}>
              <StaffBookingCard booking={booking} onChanged={onChanged} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default function StaffBookings() {
  const { profile } = useAuth()
  const [version, setVersion] = useState(0)
  const load = useCallback(() => fetchStaffBookings().then((rows) => ({ rows, version })), [version])
  const state = useAsync(load)

  return (
    <DashboardShell title="Bookings and payments" nav={staffNav(profile?.role ?? 'co_host')}>
      {state.status === 'loading' && (
        <p className="text-sm text-charcoal/60" role="status">
          Loading bookings...
        </p>
      )}
      {state.status === 'error' && (
        <div className="max-w-lg space-y-4">
          <FormAlert>{state.message}</FormAlert>
          <Button variant="secondary" onClick={() => setVersion((current) => current + 1)}>
            Try again
          </Button>
        </div>
      )}
      {state.status === 'ready' && (
        <List bookings={state.data.rows} onChanged={() => setVersion((current) => current + 1)} />
      )}
    </DashboardShell>
  )
}
