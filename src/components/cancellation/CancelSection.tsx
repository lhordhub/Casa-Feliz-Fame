import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextField from '../ui/TextField'
import { cancelDeadline, cancelState, needsRefundDetails } from '../../lib/cancellation'
import { formatDateTime, formatPeso } from '../../lib/format'
import { one } from '../../lib/relations'
import { cancelBooking } from '../../services/bookingService'
import type { Booking } from '../../types/booking'
import RefundStatus from './RefundStatus'

function CancelForm({ booking, onDone, onClose }: { booking: Booking; onDone: () => void; onClose: () => void }) {
  const refundNeeded = needsRefundDetails(booking)
  const [reason, setReason] = useState('')
  const [provider, setProvider] = useState('')
  const [accountName, setAccountName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (refundNeeded && (!provider.trim() || !accountName.trim() || !accountNumber.trim())) {
      return setError('Enter the account where we should send your refund.')
    }
    setBusy(true)
    try {
      await cancelBooking(
        booking.id,
        reason,
        refundNeeded ? { provider, accountName, accountNumber } : null,
      )
      onDone()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 max-w-md space-y-4">
      {error && <FormAlert>{error}</FormAlert>}
      <TextField
        label="Reason (optional)"
        maxLength={300}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      {refundNeeded && (
        <fieldset className="space-y-4 rounded-xl border border-champagne p-4">
          <legend className="px-1 text-sm font-medium">
            Where should we send your {formatPeso(booking.total_amount)} refund?
          </legend>
          <TextField
            label="Bank or e-wallet"
            placeholder="GCash, BDO..."
            maxLength={60}
            value={provider}
            onChange={(event) => setProvider(event.target.value)}
          />
          <TextField
            label="Account name"
            maxLength={120}
            value={accountName}
            onChange={(event) => setAccountName(event.target.value)}
          />
          <TextField
            label="Account number"
            maxLength={60}
            value={accountNumber}
            onChange={(event) => setAccountNumber(event.target.value)}
          />
        </fieldset>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={busy} className="bg-red-700 hover:bg-red-800">
          Confirm cancellation
        </Button>
        <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
          Keep my booking
        </Button>
      </div>
    </form>
  )
}

export default function CancelSection({ booking, onChanged }: { booking: Booking; onChanged: () => void }) {
  const [now] = useState(() => Date.now())
  const [open, setOpen] = useState(false)
  const zone = booking.properties?.timezone ?? 'Asia/Manila'
  const state = cancelState(booking, now)
  const deadline = formatDateTime(cancelDeadline(booking.created_at).toISOString(), zone)
  const cancellation = one(booking.cancellation_records)
  const refund = one(booking.refund_requests)

  if (booking.status === 'cancelled') {
    return (
      <section className="rounded-2xl border border-champagne bg-white/60 p-6">
        <h2 className="font-display text-2xl font-semibold">Cancellation</h2>
        <p className="mt-3 text-sm text-charcoal/70">
          {cancellation
            ? `Cancelled on ${formatDateTime(cancellation.cancelled_at, zone)}.`
            : 'This booking was cancelled.'}
          {cancellation?.reason ? ` Reason: ${cancellation.reason}` : ''}
        </p>
        {refund ? (
          <div className="mt-4">
            <RefundStatus refund={refund} timeZone={zone} />
          </div>
        ) : (
          <p className="mt-3 text-sm text-charcoal/70">No payment was made, so no refund is needed.</p>
        )}
      </section>
    )
  }

  if (state === 'hidden') return null

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">Cancellation</h2>
      {state === 'closed' ? (
        <p className="mt-3 text-sm text-charcoal/70">
          Bookings can be cancelled within 24 hours of booking. That window ended on {deadline}. Please contact
          the host if you need help.
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-charcoal/70">
            You can cancel free of charge until <strong>{deadline}</strong>.
            {needsRefundDetails(booking) && ' Because you already paid, you will be asked where to send your refund.'}
          </p>
          {open ? (
            <CancelForm booking={booking} onDone={onChanged} onClose={() => setOpen(false)} />
          ) : (
            <Button variant="secondary" className="mt-4" onClick={() => setOpen(true)}>
              Cancel this booking
            </Button>
          )}
        </>
      )}
    </section>
  )
}
