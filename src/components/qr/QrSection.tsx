import { formatDateTime } from '../../lib/format'
import { one } from '../../lib/relations'
import type { Booking } from '../../types/booking'
import BookingQr from './BookingQr'

export default function QrSection({ booking }: { booking: Booking }) {
  const token = one(booking.booking_qr_tokens)
  const zone = booking.properties?.timezone ?? 'Asia/Manila'
  const closed = booking.status === 'cancelled' || booking.status === 'rejected'

  if (closed) return null

  if (!token) {
    const waiting =
      booking.status === 'pending'
        ? 'Your QR code appears here once the host approves your booking and your payment is confirmed.'
        : booking.payment_status === 'paid'
          ? null
          : 'Your QR code appears here once your payment is confirmed.'
    if (!waiting) return null
    return (
      <section className="rounded-2xl border border-champagne bg-white/60 p-6">
        <h2 className="font-display text-2xl font-semibold">Check-in QR code</h2>
        <p className="mt-3 text-sm text-charcoal/70">{waiting}</p>
      </section>
    )
  }

  const used = Boolean(token.used_at)
  const revoked = Boolean(token.revoked_at)

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">Check-in QR code</h2>
      {used ? (
        <p className="mt-3 text-sm text-charcoal/70">
          You checked in on {formatDateTime(token.used_at as string, zone)}. This QR code can no longer be used.
        </p>
      ) : revoked ? (
        <p className="mt-3 text-sm text-charcoal/70">This QR code is no longer valid.</p>
      ) : (
        <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <BookingQr token={token.token} />
          <div className="text-sm text-charcoal/70">
            <p>Show this QR code to the host when you arrive. It works once.</p>
            <p className="mt-3 text-xs text-charcoal/55">Manual code</p>
            <p className="break-all font-mono text-xs">{token.token}</p>
          </div>
        </div>
      )}
    </section>
  )
}
