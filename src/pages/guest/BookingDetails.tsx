import { useCallback, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import CancelSection from '../../components/cancellation/CancelSection'
import ReviewSection from '../../components/reviews/ReviewSection'
import QrSection from '../../components/qr/QrSection'
import PaymentSection from '../../components/payment/PaymentSection'
import { PaymentBadge, StatusBadge } from '../../components/BookingBadges'
import DashboardShell from '../../components/DashboardShell'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/useAuth'
import { formatClock, formatDate, formatDateTime, formatPeso, plural } from '../../lib/format'
import { GUEST_NAV } from '../../lib/guestNav'
import { fetchBooking } from '../../services/bookingService'
import type { Booking } from '../../types/booking'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="text-sm text-charcoal/60">{label}</dt>
      <dd className="text-sm font-medium sm:text-right">{children}</dd>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <dl className="mt-3 divide-y divide-champagne/60">{children}</dl>
    </section>
  )
}

function Details({
  booking,
  justBooked,
  onChanged,
}: {
  booking: Booking
  justBooked: boolean
  onChanged: () => void
}) {
  const { profile } = useAuth()
  const property = booking.properties
  const zone = property?.timezone ?? 'Asia/Manila'
  const stamp = (value: string | null) => (value ? formatDateTime(value, zone) : 'Not yet')

  return (
    <div className="space-y-6">
      {justBooked && (
        <FormAlert tone="success">
          Reservation requested. Your booking reference is <strong>{booking.reference}</strong>. The
          host will review it shortly.
          {booking.payment_method === 'online' && ' Complete your online payment below.'}
        </FormAlert>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={booking.status} />
        <PaymentBadge status={booking.payment_status} />
        <span className="text-sm text-charcoal/60">{booking.reference}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Stay">
          <Row label="Property">{property?.name ?? 'Casa Feliz @ Fame'}</Row>
          <Row label="Check-in">
            {formatDate(booking.check_in)}
            {property && `, from ${formatClock(property.checkin_time)}`}
          </Row>
          <Row label="Check-out">
            {formatDate(booking.check_out)}
            {property && `, by ${formatClock(property.checkout_time)}`}
          </Row>
          <Row label="Nights">{plural(booking.nights, 'night')}</Row>
          <Row label="Guests">{plural(booking.guest_count, 'guest')}</Row>
        </Card>

        <Card title="Guest">
          <Row label="Name">{profile?.full_name ?? 'Not set'}</Row>
          <Row label="Email">{profile?.email}</Row>
          <Row label="Phone">{profile?.phone ?? 'Not set'}</Row>
        </Card>

        <Card title="Price">
          <Row label="Price per night">{formatPeso(booking.price_per_night)}</Row>
          <Row label={`${plural(booking.nights, 'night')} subtotal`}>
            {formatPeso(booking.nights * booking.price_per_night)}
          </Row>
          {booking.cleaning_fee > 0 && <Row label="Cleaning fee">{formatPeso(booking.cleaning_fee)}</Row>}
          {booking.service_fee > 0 && <Row label="Service fee">{formatPeso(booking.service_fee)}</Row>}
          <Row label="Total">{formatPeso(booking.total_amount)}</Row>
          <Row label="Payment method">{booking.payment_method === 'online' ? 'Online' : 'Onsite'}</Row>
        </Card>

        <Card title="Timeline">
          <Row label="Requested">{stamp(booking.created_at)}</Row>
          <Row label="Approved">{stamp(booking.approved_at)}</Row>
          <Row label="Checked in">{stamp(booking.checked_in_at)}</Row>
          <Row label="Checked out">{stamp(booking.checked_out_at)}</Row>
        </Card>
      </div>

      <QrSection booking={booking} />
      <PaymentSection booking={booking} onChanged={onChanged} />
      <CancelSection booking={booking} onChanged={onChanged} />
      <ReviewSection booking={booking} onChanged={onChanged} />
    </div>
  )
}

export default function BookingDetails() {
  const { id = '' } = useParams()
  const location = useLocation()
  const justBooked = Boolean((location.state as { justBooked?: boolean } | null)?.justBooked)
  const [version, setVersion] = useState(0)
  const load = useCallback(() => fetchBooking(id).then((value) => ({ value, version })), [id, version])
  const state = useAsync(load)

  return (
    <DashboardShell title="Booking details" nav={GUEST_NAV}>
      <Link to="/guest" className="mb-6 inline-block text-sm text-charcoal/60 underline-offset-4 hover:underline">
        Back to my bookings
      </Link>

      {state.status === 'loading' && (
        <p className="text-sm text-charcoal/60" role="status">
          Loading booking...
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
      {state.status === 'ready' && !state.data.value && (
        <div className="max-w-lg">
          <FormAlert>We could not find that booking.</FormAlert>
        </div>
      )}
      {state.status === 'ready' && state.data.value && (
        <Details
          booking={state.data.value}
          justBooked={justBooked}
          onChanged={() => setVersion((current) => current + 1)}
        />
      )}
    </DashboardShell>
  )
}
