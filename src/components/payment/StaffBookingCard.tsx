import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { PaymentBadge, StatusBadge } from '../BookingBadges'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import { formatDate, formatDateTime, formatPeso, plural } from '../../lib/format'
import RefundStatus from '../cancellation/RefundStatus'
import { checkOutBooking } from '../../services/checkinService'
import { one } from '../../lib/relations'
import { processRefund, recordOnsitePayment, reviewBooking, reviewPayment } from '../../services/paymentService'
import type { StaffBooking } from '../../types/booking'
import SignedImage from './SignedImage'

export default function StaffBookingCard({
  booking,
  onChanged,
}: {
  booking: StaffBooking
  onChanged: () => void
}) {
  const zone = booking.properties?.timezone ?? 'Asia/Manila'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [showProof, setShowProof] = useState(false)
  const [refundMode, setRefundMode] = useState<'complete' | 'decline' | null>(null)
  const [refundText, setRefundText] = useState('')
  const refund = one(booking.refund_requests)
  const cancellation = one(booking.cancellation_records)

  const reviewable = ['pending', 'approved', 'checked_in'].includes(booking.status)
  const submitted = reviewable ? booking.payments.find((payment) => payment.status === 'submitted') : undefined
  const canCollectOnsite =
    booking.payment_method === 'onsite' && booking.status === 'approved' && booking.payment_status === 'unpaid'

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setRejecting(false)
      setReason('')
      setRefundMode(null)
      setRefundText('')
      onChanged()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="rounded-2xl border border-champagne bg-white/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-charcoal/55">{booking.reference}</p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {formatDate(booking.check_in)} to {formatDate(booking.check_out)}
          </p>
          <p className="mt-1 text-sm text-charcoal/70">
            {plural(booking.nights, 'night')}, {plural(booking.guest_count, 'guest')},{' '}
            {formatPeso(booking.total_amount)}, {booking.payment_method === 'online' ? 'online' : 'onsite'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={booking.status} />
          <PaymentBadge status={booking.payment_status} />
        </div>
      </div>

      <p className="mt-3 text-sm">
        <span className="font-medium">{booking.profiles?.full_name ?? 'Guest'}</span>
        <span className="text-charcoal/60">
          {' '}
          {booking.profiles?.email}
          {booking.profiles?.phone ? `, ${booking.profiles.phone}` : ''}
        </span>
      </p>
      <p className="mt-1 text-xs text-charcoal/55">Requested {formatDateTime(booking.created_at, zone)}</p>

      {submitted && (
        <div className="mt-4 rounded-xl border border-champagne bg-ivory p-4 text-sm">
          <p className="font-medium">Payment proof awaiting review</p>
          <p className="mt-1 text-charcoal/70">
            {submitted.provider}, reference {submitted.reference_number}, {formatPeso(submitted.amount)}, sent{' '}
            {formatDateTime(submitted.submitted_at, zone)}
          </p>
          {submitted.proof_path && (
            <div className="mt-3">
              {showProof ? (
                <SignedImage
                  bucket="payment-proofs"
                  path={submitted.proof_path}
                  alt="Payment proof"
                  className="max-h-96"
                />
              ) : (
                <Button variant="secondary" className="px-4 py-2" onClick={() => setShowProof(true)}>
                  View proof
                </Button>
              )}
            </div>
          )}
          {rejecting ? (
            <div className="mt-3 space-y-3">
              <label htmlFor={`reason-${submitted.id}`} className="block text-sm font-medium">
                Reason for rejecting
              </label>
              <input
                id={`reason-${submitted.id}`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={200}
                className="w-full rounded-xl border border-champagne bg-white/70 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sage"
              />
              <div className="flex gap-2">
                <Button
                  loading={busy}
                  disabled={!reason.trim()}
                  onClick={() => run(() => reviewPayment(booking.id, submitted.id, false, reason))}
                >
                  Confirm rejection
                </Button>
                <Button variant="secondary" onClick={() => setRejecting(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button loading={busy} onClick={() => run(() => reviewPayment(booking.id, submitted.id, true))}>
                <Check className="h-4 w-4" aria-hidden="true" />
                Verify payment
              </Button>
              <Button variant="secondary" onClick={() => setRejecting(true)}>
                <X className="h-4 w-4" aria-hidden="true" />
                Reject payment
              </Button>
            </div>
          )}
        </div>
      )}

      {booking.status === 'cancelled' && (
        <p className="mt-3 text-sm text-charcoal/70">
          Cancelled by the guest{cancellation ? ` on ${formatDateTime(cancellation.cancelled_at, zone)}` : ''}.
          {cancellation?.reason ? ` Reason: ${cancellation.reason}` : ''}
        </p>
      )}

      {refund && (
        <div className="mt-4 space-y-3">
          <RefundStatus refund={refund} timeZone={zone} />
          {(refund.status === 'requested' || refund.status === 'processing') && (
            <>
              {refundMode ? (
                <div className="space-y-3">
                  <label htmlFor={`refund-${refund.id}`} className="block text-sm font-medium">
                    {refundMode === 'complete' ? 'Refund reference number' : 'Reason for declining'}
                  </label>
                  <input
                    id={`refund-${refund.id}`}
                    value={refundText}
                    onChange={(event) => setRefundText(event.target.value)}
                    maxLength={200}
                    className="w-full rounded-xl border border-champagne bg-white/70 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sage"
                  />
                  <div className="flex gap-2">
                    <Button
                      loading={busy}
                      disabled={!refundText.trim()}
                      onClick={() =>
                        run(() =>
                          refundMode === 'complete'
                            ? processRefund(booking.id, refund.id, 'completed', refundText)
                            : processRefund(booking.id, refund.id, 'declined', undefined, refundText),
                        )
                      }
                    >
                      {refundMode === 'complete' ? 'Mark refund sent' : 'Confirm decline'}
                    </Button>
                    <Button variant="secondary" onClick={() => setRefundMode(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {refund.status === 'requested' && (
                    <Button variant="secondary" loading={busy} onClick={() => run(() => processRefund(booking.id, refund.id, 'processing'))}>
                      Start processing
                    </Button>
                  )}
                  <Button onClick={() => setRefundMode('complete')}>Mark refund sent</Button>
                  <Button variant="secondary" onClick={() => setRefundMode('decline')}>
                    Decline refund
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {error && (
        <div className="mt-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}

      {booking.status === 'checked_in' && (
        <div className="mt-4">
          <Button loading={busy} onClick={() => run(() => checkOutBooking(booking.id))}>
            Check out guest
          </Button>
        </div>
      )}

      {(booking.status === 'pending' || canCollectOnsite) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {booking.status === 'pending' && (
            <>
              <Button loading={busy} onClick={() => run(() => reviewBooking(booking.id, true))}>
                Approve booking
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => run(() => reviewBooking(booking.id, false))}>
                Reject booking
              </Button>
            </>
          )}
          {canCollectOnsite && (
            <Button loading={busy} onClick={() => run(() => recordOnsitePayment(booking.id))}>
              Record onsite payment of {formatPeso(booking.total_amount)}
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
