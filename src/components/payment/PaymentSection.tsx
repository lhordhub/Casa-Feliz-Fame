import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextField from '../ui/TextField'
import { useAuth } from '../../context/useAuth'
import { formatDateTime, formatPeso } from '../../lib/format'
import { submitPaymentProof, validateFile } from '../../services/paymentService'
import type { Booking } from '../../types/booking'
import PaymentInstructions from './PaymentInstructions'
import SignedImage from './SignedImage'

function ProofForm({ booking, onDone }: { booking: Booking; onDone: () => void }) {
  const { profile } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [provider, setProvider] = useState('')
  const [reference, setReference] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!profile) return
    setError(null)
    if (!provider.trim()) return setError('Enter the payment method you used, such as GCash.')
    if (reference.trim().length < 4) return setError('Enter the reference number from your receipt.')
    if (!file) return setError('Attach a screenshot or PDF of your payment.')
    const invalid = validateFile(file)
    if (invalid) return setError(invalid)

    setBusy(true)
    try {
      await submitPaymentProof(profile.id, booking.id, provider, reference, file)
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
        label="Payment method used"
        placeholder="GCash, bank transfer, ..."
        maxLength={60}
        value={provider}
        onChange={(event) => setProvider(event.target.value)}
      />
      <TextField
        label="Reference number"
        maxLength={64}
        value={reference}
        onChange={(event) => setReference(event.target.value)}
      />
      <div>
        <label htmlFor="proof-file" className="mb-1.5 block text-sm font-medium">
          Proof of payment
        </label>
        <input
          id="proof-file"
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-4 file:rounded-xl file:border-0 file:bg-champagne file:px-4 file:py-2.5 file:text-sm file:font-medium"
        />
        <p className="mt-1.5 text-xs text-charcoal/60">JPG, PNG, WebP or PDF, up to 5 MB.</p>
      </div>
      <Button type="submit" loading={busy}>
        Submit payment proof
      </Button>
    </form>
  )
}

export default function PaymentSection({ booking, onChanged }: { booking: Booking; onChanged: () => void }) {
  const zone = booking.properties?.timezone ?? 'Asia/Manila'
  const latest = [...booking.payments].sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))[0]
  const open = booking.status === 'pending' || booking.status === 'approved'
  const canPay =
    booking.payment_method === 'online' &&
    open &&
    (booking.payment_status === 'unpaid' || booking.payment_status === 'rejected')

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">Payment</h2>

      {booking.payment_method === 'onsite' && (
        <p className="mt-3 text-sm text-charcoal/70">
          {booking.payment_status === 'paid'
            ? 'Your payment was received onsite. Thank you!'
            : `Please pay ${formatPeso(booking.total_amount)} when you arrive. Staff will record your payment at check-in.`}
        </p>
      )}

      {booking.payment_method === 'online' && booking.payment_status === 'paid' && (
        <FormAlert tone="success">Your payment of {formatPeso(booking.total_amount)} was verified.</FormAlert>
      )}

      {booking.payment_method === 'online' && booking.payment_status === 'submitted' && latest && (
        <div className="mt-3 space-y-3">
          <FormAlert tone="info">
            Your proof was submitted on {formatDateTime(latest.submitted_at, zone)}. Staff will verify it
            shortly.
          </FormAlert>
        </div>
      )}

      {booking.payment_method === 'online' && booking.payment_status === 'rejected' && latest?.rejection_reason && (
        <div className="mt-3">
          <FormAlert>Your last payment proof was rejected: {latest.rejection_reason}. Please submit a new one.</FormAlert>
        </div>
      )}

      {canPay && (
        <>
          <p className="mt-3 text-sm text-charcoal/70">
            Send exactly <strong>{formatPeso(booking.total_amount)}</strong> to one of the accounts below, then
            upload your proof.
          </p>
          <div className="mt-4">
            <PaymentInstructions />
          </div>
          <ProofForm booking={booking} onDone={onChanged} />
        </>
      )}

      {booking.payment_method === 'online' && !canPay && booking.payment_status === 'unpaid' && (
        <p className="mt-3 text-sm text-charcoal/70">This booking no longer accepts payments.</p>
      )}

      {booking.payments.some((payment) => payment.proof_path) && booking.payment_status !== 'paid' && latest?.proof_path && (
        <div className="mt-5">
          <p className="mb-2 text-sm text-charcoal/60">Your latest proof</p>
          <SignedImage bucket="payment-proofs" path={latest.proof_path} alt="Your payment proof" className="max-h-64" />
        </div>
      )}
    </section>
  )
}
