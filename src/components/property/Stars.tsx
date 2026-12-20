import { Star } from 'lucide-react'

export default function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${star <= Math.round(value) ? 'fill-champagne text-champagne' : 'text-charcoal/25'}`}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}
