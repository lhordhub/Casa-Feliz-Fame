import { useCallback } from 'react'
import ColumnChart from '../../components/charts/ColumnChart'
import DashboardShell from '../../components/DashboardShell'
import FormAlert from '../../components/ui/FormAlert'
import { useAsync } from '../../hooks/useAsync'
import { computeAnalytics } from '../../lib/analytics'
import { todayIn } from '../../lib/dates'
import { formatPeso } from '../../lib/format'
import { staffNav } from '../../lib/staffNav'
import { fetchStaffBookings } from '../../services/paymentService'

function compactPeso(value: number) {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}${Number((abs / 1_000).toFixed(1))}k`
  return `${sign}${Math.round(abs)}`
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-champagne bg-white/60 p-5">
      <p className="text-sm text-charcoal/60">{label}</p>
      <p className="mt-2 font-display text-4xl font-semibold">{value}</p>
      {note && <p className="mt-1 text-xs text-charcoal/55">{note}</p>}
    </div>
  )
}

function MethodBar({ label, value, total }: { label: string; value: number; total: number }) {
  const share = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-medium">
          {formatPeso(value)} <span className="text-charcoal/55">({share}%)</span>
        </span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-eucalyptus/60" role="img" aria-label={`${label} ${share} percent`}>
        <div className="h-2 rounded-full bg-leaf" style={{ width: `${share}%` }} />
      </div>
    </div>
  )
}

export default function Revenue() {
  const load = useCallback(() => fetchStaffBookings(), [])
  const state = useAsync(load)

  const zone = state.status === 'ready' ? (state.data[0]?.properties?.timezone ?? 'Asia/Manila') : 'Asia/Manila'
  const analytics = state.status === 'ready' ? computeAnalytics(state.data, todayIn(zone), zone) : null

  return (
    <DashboardShell title="Revenue" nav={staffNav('superhost')}>
      {state.status === 'loading' && <p className="text-sm text-charcoal/60" role="status">Loading...</p>}
      {state.status === 'error' && <div className="max-w-lg"><FormAlert>{state.message}</FormAlert></div>}
      {analytics && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Tile label="Net revenue, 12 months" value={formatPeso(analytics.totals.netRevenue)} note={`${formatPeso(analytics.totals.collected)} collected, ${formatPeso(analytics.totals.refunded)} refunded`} />
            <Tile label="Average booking" value={formatPeso(Math.round(analytics.totals.averageBooking))} note="Approved and completed stays" />
            <Tile label="Occupancy this month" value={`${analytics.totals.occupancyThisMonth}%`} />
            <Tile label="Cancellation rate" value={`${analytics.totals.cancellationRate}%`} note="Of reviewed bookings" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ColumnChart title="Net revenue" subtitle="Verified payments minus refunds sent, per month" data={analytics.netRevenue} format={formatPeso} axisFormat={compactPeso} />
            <ColumnChart title="Occupancy" subtitle="Share of nights booked each month" data={analytics.occupancy} format={(value) => `${value}%`} axisFormat={(value) => `${Math.round(value)}%`} />
            <ColumnChart title="Booking requests" subtitle="Requests created each month" data={analytics.bookingsCreated} format={(value) => String(value)} axisFormat={(value) => String(Math.round(value))} integer />
            <section className="rounded-2xl border border-champagne bg-white/60 p-5">
              <h2 className="font-display text-2xl font-semibold">Collected by payment method</h2>
              <p className="text-sm text-charcoal/60">Verified payments, last 12 months</p>
              <div className="mt-6 space-y-5">
                <MethodBar label="Online" value={analytics.byMethod.online} total={analytics.byMethod.online + analytics.byMethod.onsite} />
                <MethodBar label="Onsite" value={analytics.byMethod.onsite} total={analytics.byMethod.online + analytics.byMethod.onsite} />
              </div>
            </section>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
