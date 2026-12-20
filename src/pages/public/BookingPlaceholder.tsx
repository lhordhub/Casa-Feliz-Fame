import { Link, useSearchParams } from 'react-router-dom'
import PublicLayout from '../../components/PublicLayout'
import { formatDate } from '../../lib/format'

export default function BookingPlaceholder() {
  const [params] = useSearchParams()
  const checkIn = params.get('checkIn')
  const checkOut = params.get('checkOut')
  const guests = params.get('guests')

  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-4xl font-semibold">Booking opens in the next step</h1>
        <p className="mt-4 text-sm text-charcoal/70">
          The reservation page is built in Step 6.
          {checkIn && checkOut && guests
            ? ` Your selection: ${formatDate(checkIn)} to ${formatDate(checkOut)}, ${guests} guest(s).`
            : ''}
        </p>
        <Link
          to="/property"
          className="mt-6 inline-flex rounded-xl border border-champagne px-5 py-3 text-sm font-medium transition-colors hover:bg-champagne/30"
        >
          Back to the property
        </Link>
      </div>
    </PublicLayout>
  )
}
