import { useState } from 'react'
import type { FormEvent } from 'react'
import { Banknote, CalendarCheck, Smartphone } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PublicLayout from '../../components/PublicLayout'
import AvailabilityCalendar from '../../components/property/AvailabilityCalendar'
import { PropertyError, PropertyLoading } from '../../components/property/PropertyPageState'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import TextField from '../../components/ui/TextField'
import { usePropertyData } from '../../hooks/usePropertyData'
import { useQuote } from '../../hooks/useQuote'
import { formatClock, formatDate, formatPeso, plural } from '../../lib/format'
import { createBooking } from '../../services/bookingService'
import type { PaymentMethod } from '../../types/booking'
import type { PropertyBundle } from '../../types/property'

const METHODS: { value: PaymentMethod; title: string; text: string; icon: typeof Banknote }[] = [
  {
    value: 'onsite',
    title: 'Pay onsite',
    text: 'Pay in person when you arrive. Staff record your payment at check-in.',
    icon: Banknote,
  },
  {
    value: 'online',
    title: 'Pay online',
    text: 'Send your payment and upload the proof. Staff verify it before your QR code is issued.',
    icon: Smartphone,
  },
]

function BookingForm({ data }: { data: PropertyBundle }) {
  const { property, unavailable, today } = data
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [checkIn, setCheckIn] = useState(params.get('checkIn') ?? '')
  const [checkOut, setCheckOut] = useState(params.get('checkOut') ?? '')
  const [guests, setGuests] = useState(params.get('guests') ?? '1')
  const [method, setMethod] = useState<PaymentMethod>('onsite')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const guestCount = Number(guests)
  const { quote, error: quoteError, loading } = useQuote(checkIn, checkOut, guestCount)
  const canSubmit = Boolean(quote?.available) && !loading && !submitting

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!quote?.available) return
    setError(null)
    setSubmitting(true)
    try {
      const created = await createBooking(checkIn, checkOut, guestCount, method)
      navigate(`/guest/bookings/${created.id}`, { replace: true, state: { justBooked: true } })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-10">
        <section>
          <h2 className="font-display text-3xl font-semibold">Your stay</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <TextField
              label="Check-in"
              type="date"
              min={today}
              value={checkIn}
              onChange={(event) => setCheckIn(event.target.value)}
            />
            <TextField
              label="Check-out"
              type="date"
              min={checkIn || today}
              value={checkOut}
              onChange={(event) => setCheckOut(event.target.value)}
            />
            <TextField
              label="Guests"
              type="number"
              min={1}
              max={property.max_guests}
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              hint={`Up to ${plural(property.max_guests, 'guest')}`}
            />
          </div>
          <p className="mt-3 text-sm text-charcoal/60">
            Check-in from {formatClock(property.checkin_time)}, check-out by{' '}
            {formatClock(property.checkout_time)}.
          </p>
          <div className="mt-6">
            <AvailabilityCalendar unavailable={unavailable} today={today} />
          </div>
        </section>

        <section>
          <h2 className="font-display text-3xl font-semibold">How would you like to pay?</h2>
          <div role="radiogroup" aria-label="Payment method" className="mt-5 grid gap-4 sm:grid-cols-2">
            {METHODS.map(({ value, title, text, icon: Icon }) => {
              const selected = method === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMethod(value)}
                  className={`rounded-2xl border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${
                    selected
                      ? 'border-charcoal bg-eucalyptus/40'
                      : 'border-champagne bg-white/60 hover:bg-champagne/20'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <p className="mt-3 font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-charcoal/70">{text}</p>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-3xl border border-champagne bg-white/80 p-6 shadow-sm">
          <h2 className="font-display text-2xl font-semibold">{property.name}</h2>

          <div className="mt-5 space-y-4">
            {error && <FormAlert>{error}</FormAlert>}
            {quoteError && <FormAlert>{quoteError}</FormAlert>}
            {quote && !quote.available && quote.reason && <FormAlert>{quote.reason}</FormAlert>}
            {!checkIn || !checkOut ? (
              <FormAlert tone="info">Choose your dates to see the price.</FormAlert>
            ) : null}
          </div>

          {quote && quote.available && (
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-charcoal/70">
                  {formatDate(checkIn)} to {formatDate(checkOut)}
                </dt>
                <dd>{plural(quote.nights, 'night')}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal/70">
                  {formatPeso(quote.price_per_night)} x {plural(quote.nights, 'night')}
                </dt>
                <dd>{formatPeso(quote.nights * quote.price_per_night)}</dd>
              </div>
              {quote.cleaning_fee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-charcoal/70">Cleaning fee</dt>
                  <dd>{formatPeso(quote.cleaning_fee)}</dd>
                </div>
              )}
              {quote.service_fee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-charcoal/70">Service fee</dt>
                  <dd>{formatPeso(quote.service_fee)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-champagne/70 pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatPeso(quote.total_amount)}</dd>
              </div>
              <div className="flex justify-between text-charcoal/70">
                <dt>Payment</dt>
                <dd>{method === 'online' ? 'Online' : 'Onsite'}</dd>
              </div>
            </dl>
          )}

          <Button type="submit" className="mt-6 w-full" disabled={!canSubmit} loading={submitting}>
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Checking...' : 'Request reservation'}
          </Button>
          <p className="mt-4 text-xs text-charcoal/55">
            Your request is sent to the host for approval. The price shown is calculated by our
            server and is final. You can cancel within 24 hours of booking.
          </p>
        </div>
      </aside>
    </form>
  )
}

function BookingContent() {
  const state = usePropertyData()
  if (state.status === 'loading') return <PropertyLoading />
  if (state.status === 'error') return <PropertyError message={state.message} />
  return <BookingForm data={state.data} />
}

export default function BookingPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Link to="/property" className="text-sm text-charcoal/60 underline-offset-4 hover:underline">
          Back to the property
        </Link>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">Reserve your stay</h1>
        <div className="mt-10">
          <BookingContent />
        </div>
      </div>
    </PublicLayout>
  )
}
