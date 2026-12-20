import { useState } from 'react'
import { CalendarDays, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PaymentBadge, StatusBadge } from '../../components/BookingBadges'
import DashboardShell from '../../components/DashboardShell'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import { useAsync } from '../../hooks/useAsync'
import { formatDate, formatPeso, plural } from '../../lib/format'
import { GUEST_NAV } from '../../lib/guestNav'
import { fetchMyBookings } from '../../services/bookingService'
import type { Booking } from '../../types/booking'

type Filter = 'all' | 'upcoming' | 'pending' | 'approved' | 'closed' | 'completed'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'closed', label: 'Cancelled or rejected' },
  { value: 'completed', label: 'Completed' },
]

function matches(booking: Booking, filter: Filter) {
  if (filter === 'all') return true
  if (filter === 'upcoming') return booking.status === 'pending' || booking.status === 'approved'
  if (filter === 'closed') return booking.status === 'cancelled' || booking.status === 'rejected'
  return booking.status === filter
}

function BookingCard({ booking }: { booking: Booking }) {
  return (
    <Link
      to={`/guest/bookings/${booking.id}`}
      className="flex items-center gap-4 rounded-2xl border border-champagne bg-white/60 p-5 transition-colors hover:bg-champagne/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium tracking-wide text-charcoal/55">{booking.reference}</p>
        <p className="mt-1 font-display text-2xl font-semibold">
          {formatDate(booking.check_in)} to {formatDate(booking.check_out)}
        </p>
        <p className="mt-1 text-sm text-charcoal/70">
          {plural(booking.nights, 'night')}, {plural(booking.guest_count, 'guest')},{' '}
          {formatPeso(booking.total_amount)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <StatusBadge status={booking.status} />
          <PaymentBadge status={booking.payment_status} />
        </div>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-charcoal/40" aria-hidden="true" />
    </Link>
  )
}

function BookingList({ bookings }: { bookings: Booking[] }) {
  const [filter, setFilter] = useState<Filter>('all')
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
              filter === value
                ? 'bg-charcoal text-ivory'
                : 'border border-champagne hover:bg-champagne/30'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-champagne p-10 text-center">
          <CalendarDays className="mx-auto h-8 w-8 text-charcoal/40" aria-hidden="true" />
          <p className="mt-3 text-sm text-charcoal/70">
            {bookings.length === 0
              ? 'You have no bookings yet.'
              : 'No bookings match this filter.'}
          </p>
          {bookings.length === 0 && (
            <Link
              to="/property"
              className="mt-4 inline-flex rounded-xl bg-charcoal px-5 py-3 text-sm font-medium text-ivory hover:bg-charcoal/90"
            >
              See the property
            </Link>
          )}
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {visible.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default function GuestHome() {
  const state = useAsync(fetchMyBookings)

  return (
    <DashboardShell title="My bookings" nav={GUEST_NAV}>
      {state.status === 'loading' && (
        <p className="text-sm text-charcoal/60" role="status">
          Loading your bookings...
        </p>
      )}
      {state.status === 'error' && (
        <div className="max-w-lg space-y-4">
          <FormAlert>{state.message}</FormAlert>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Try again
          </Button>
        </div>
      )}
      {state.status === 'ready' && <BookingList bookings={state.data} />}
    </DashboardShell>
  )
}
