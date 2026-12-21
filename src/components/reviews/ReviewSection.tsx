import { useState } from 'react'
import type { FormEvent } from 'react'
import { Star } from 'lucide-react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextArea from '../ui/TextArea'
import Stars from '../property/Stars'
import { formatDateTime } from '../../lib/format'
import { one } from '../../lib/relations'
import { submitReview } from '../../services/reviewService'
import type { Booking } from '../../types/booking'

function ReviewForm({ booking, onDone }: { booking: Booking; onDone: () => void }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (rating < 1) return setError('Choose a rating from 1 to 5 stars.')
    setBusy(true)
    try {
      await submitReview(booking.id, rating, comment)
      onDone()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 max-w-md space-y-4">
      {error && <FormAlert>{error}</FormAlert>}
      <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} star${value === 1 ? '' : 's'}`}
            onClick={() => setRating(value)}
            className="rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
          >
            <Star className={`h-8 w-8 ${value <= rating ? 'fill-champagne text-champagne' : 'text-charcoal/30'}`} aria-hidden="true" />
          </button>
        ))}
      </div>
      <TextArea label="Tell future guests about your stay (optional)" maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
      <Button type="submit" loading={busy}>
        Submit review
      </Button>
    </form>
  )
}

export default function ReviewSection({ booking, onChanged }: { booking: Booking; onChanged: () => void }) {
  if (booking.status !== 'completed') return null
  const review = one(booking.reviews)
  const zone = booking.properties?.timezone ?? 'Asia/Manila'

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">Your review</h2>
      {review ? (
        <div className="mt-3 space-y-2">
          <Stars value={review.rating} size="h-5 w-5" />
          {review.comment && <p className="text-sm text-charcoal/80">{review.comment}</p>}
          <p className="text-xs text-charcoal/55">Posted {formatDateTime(review.created_at, zone)}</p>
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-charcoal/70">Thanks for staying with us. How was it?</p>
          <ReviewForm booking={booking} onDone={onChanged} />
        </>
      )}
    </section>
  )
}
