import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { expandRanges, hasUnavailableNight, nightsBetween } from '../../lib/dates'
import { formatPeso, plural } from '../../lib/format'
import type { DateRange, Property } from '../../types/property'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextField from '../ui/TextField'

interface PricingCardProps {
  property: Property
  unavailable: DateRange[]
  today: string
}

export default function PricingCard({ property, unavailable, today }: PricingCardProps) {
  const navigate = useNavigate()
  const blocked = useMemo(() => expandRanges(unavailable), [unavailable])
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState('1')
  const [error, setError] = useState<string | null>(null)

  const nights = checkIn && checkOut && checkOut > checkIn ? nightsBetween(checkIn, checkOut) : 0
  const total = nights * property.price_per_night + property.cleaning_fee + property.service_fee

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const guestCount = Number(guests)

    if (!checkIn || !checkOut) return setError('Choose your check-in and check-out dates.')
    if (checkIn < today) return setError('Check-in cannot be in the past.')
    if (checkOut <= checkIn) return setError('Check-out must be after check-in.')
    if (!Number.isInteger(guestCount) || guestCount < 1) return setError('Enter the number of guests.')
    if (guestCount > property.max_guests) {
      return setError(`This property fits up to ${plural(property.max_guests, 'guest')}.`)
    }
    if (hasUnavailableNight(checkIn, checkOut, blocked)) {
      return setError('Some of those nights are not available. Check the calendar and try other dates.')
    }

    navigate(`/book?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guestCount}`)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-champagne bg-white/80 p-6 shadow-sm"
    >
      <p>
        <span className="font-display text-4xl font-semibold">{formatPeso(property.price_per_night)}</span>
        <span className="text-sm text-charcoal/60"> / night</span>
      </p>

      <div className="mt-5 space-y-4">
        {error && <FormAlert>{error}</FormAlert>}

        <div className="grid grid-cols-2 gap-3">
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
        </div>

        <TextField
          label="Guests"
          type="number"
          min={1}
          max={property.max_guests}
          value={guests}
          onChange={(event) => setGuests(event.target.value)}
          hint={`Up to ${plural(property.max_guests, 'guest')}`}
        />

        <Button type="submit" className="w-full">
          Reserve
        </Button>
      </div>

      {nights > 0 && (
        <dl className="mt-5 space-y-2 border-t border-champagne/70 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-charcoal/70">
              {formatPeso(property.price_per_night)} x {plural(nights, 'night')}
            </dt>
            <dd>{formatPeso(nights * property.price_per_night)}</dd>
          </div>
          {property.cleaning_fee > 0 && (
            <div className="flex justify-between">
              <dt className="text-charcoal/70">Cleaning fee</dt>
              <dd>{formatPeso(property.cleaning_fee)}</dd>
            </div>
          )}
          {property.service_fee > 0 && (
            <div className="flex justify-between">
              <dt className="text-charcoal/70">Service fee</dt>
              <dd>{formatPeso(property.service_fee)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-champagne/70 pt-3 font-semibold">
            <dt>Estimated total</dt>
            <dd>{formatPeso(total)}</dd>
          </div>
        </dl>
      )}

      <p className="mt-4 text-xs text-charcoal/55">
        You will not be charged yet. The final price is confirmed when you submit your reservation.
      </p>
    </form>
  )
}
