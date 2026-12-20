import { formatMonthYear } from '../../lib/format'
import type { Review } from '../../types/property'
import Stars from './Stars'

interface ReviewsSectionProps {
  reviews: Review[]
  limit?: number
}

export default function ReviewsSection({ reviews, limit }: ReviewsSectionProps) {
  if (reviews.length === 0) {
    return (
      <p className="rounded-2xl border border-champagne/70 bg-white/60 p-5 text-sm text-charcoal/70">
        No reviews yet. Guests can leave a review after completing their stay.
      </p>
    )
  }

  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
  const visible = limit ? reviews.slice(0, limit) : reviews

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="font-display text-4xl font-semibold">{average.toFixed(1)}</span>
        <div>
          <Stars value={average} />
          <p className="mt-0.5 text-sm text-charcoal/60">
            {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </p>
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((review) => (
          <li key={review.id} className="rounded-2xl border border-champagne/70 bg-white/60 p-5">
            <Stars value={review.rating} />
            {review.comment && (
              <p className="mt-3 text-sm leading-relaxed text-charcoal/80">{review.comment}</p>
            )}
            <p className="mt-4 text-sm font-medium">{review.reviewer_name}</p>
            <p className="text-xs text-charcoal/55">{formatMonthYear(review.created_at)}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
