import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import FormAlert from '../ui/FormAlert'
import { useAsync } from '../../hooks/useAsync'
import { todayIn } from '../../lib/dates'
import { formatDate, formatPeso } from '../../lib/format'
import { computeOverview } from '../../lib/stats'
import { fetchStaffBookings } from '../../services/paymentService'
import type { StaffBooking } from '../../types/booking'

function Tile({ label, value, to }: { label: string; value: string | number; to?: string }) {
  const body = (
    <>
      <p className="text-sm text-charcoal/60">{label}</p>
      <p className="mt-2 font-display text-4xl font-semibold">{value}</p>
    </>
  )
  const style = 'rounded-2xl border border-champagne bg-white/60 p-5'
  return to ? (
    <Link to={to} className={`${style} transition-colors hover:bg-champagne/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage`}>
      {body}
    </Link>
  ) : (
    <div className={style}>{body}</div>
  )
}

function MiniList({ title, items, empty }: { title: string; items: StaffBooking[]; empty: string }) {
  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-5">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-charcoal/60">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-champagne/60">
          {items.slice(0, 6).map((booking) => (
            <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span className="font-medium">{booking.profiles?.full_name ?? booking.profiles?.email ?? 'Guest'}</span>
              <span className="text-charcoal/60">
                {booking.reference}, {formatDate(booking.check_in)} to {formatDate(booking.check_out)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function OverviewPanel({ base, showRevenue }: { base: string; showRevenue: boolean }) {
  const load = useCallback(() => fetchStaffBookings(), [])
  const state = useAsync(load)

  if (state.status === 'loading') return <p className="text-sm text-charcoal/60" role="status">Loading overview...</p>
  if (state.status === 'error') return <div className="max-w-lg"><FormAlert>{state.message}</FormAlert></div>

  const zone = state.data[0]?.properties?.timezone ?? 'Asia/Manila'
  const overview = computeOverview(state.data, todayIn(zone), zone)
  const bookings = `${base}/bookings`

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Awaiting approval" value={overview.awaitingApproval.length} to={bookings} />
        <Tile label="Payments to verify" value={overview.paymentsToVerify.length} to={bookings} />
        <Tile label="Open refunds" value={overview.openRefunds.length} to={bookings} />
        <Tile label="Upcoming stays" value={overview.upcoming} />
        <Tile label="Arriving today" value={overview.arrivingToday.length} to={`${base}/scan`} />
        <Tile label="In house now" value={overview.inHouse.length} />
        <Tile label="Departing today" value={overview.departingToday.length} to={bookings} />
        {showRevenue && <Tile label="Collected this month" value={formatPeso(overview.collectedThisMonth)} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <MiniList title="Arriving today" items={overview.arrivingToday} empty="No arrivals today." />
        <MiniList title="In house" items={overview.inHouse} empty="No guests checked in right now." />
        <MiniList title="Awaiting approval" items={overview.awaitingApproval} empty="Nothing waiting for approval." />
        <MiniList title="Payments to verify" items={overview.paymentsToVerify} empty="No payment proofs waiting." />
      </div>
    </div>
  )
}
