import { useCallback, useState } from 'react'
import DashboardShell from '../../components/DashboardShell'
import Stars from '../../components/property/Stars'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime } from '../../lib/format'
import { staffNav } from '../../lib/staffNav'
import { fetchAllReviews, setReviewHidden } from '../../services/reviewService'

export default function Reviews() {
  const [version, setVersion] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(() => fetchAllReviews().then((rows) => ({ rows, version })), [version])
  const state = useAsync(load)

  async function toggle(id: string, hidden: boolean) {
    setError(null)
    try {
      await setReviewHidden(id, hidden)
      setVersion((value) => value + 1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.')
    }
  }

  const rows = state.status === 'ready' ? state.data.rows : []
  const visible = rows.filter((row) => !row.is_hidden)
  const average = visible.length ? visible.reduce((sum, row) => sum + row.rating, 0) / visible.length : 0

  return (
    <DashboardShell title="Reviews" nav={staffNav('superhost')}>
      <p className="mb-6 max-w-2xl text-sm text-charcoal/70">
        Guests can review a stay after check-out. Hidden reviews disappear from the public website and from the average, but you keep them here.
      </p>
      {error && <div className="mb-6 max-w-lg"><FormAlert>{error}</FormAlert></div>}
      {state.status === 'loading' && <p className="text-sm text-charcoal/60" role="status">Loading...</p>}
      {state.status === 'error' && <div className="max-w-lg"><FormAlert>{state.message}</FormAlert></div>}
      {state.status === 'ready' && rows.length === 0 && (
        <p className="rounded-2xl border border-dashed border-champagne p-10 text-center text-sm text-charcoal/70">No reviews yet.</p>
      )}
      {state.status === 'ready' && rows.length > 0 && (
        <>
          <p className="mb-6 text-sm">
            Public average: <span className="font-display text-3xl font-semibold">{average.toFixed(1)}</span>{' '}
            <span className="text-charcoal/60">from {visible.length} visible review{visible.length === 1 ? '' : 's'}</span>
          </p>
          <ul className="space-y-4">
            {rows.map((review) => (
              <li key={review.id} className="rounded-2xl border border-champagne bg-white/60 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Stars value={review.rating} size="h-5 w-5" />
                    <p className="mt-2 text-sm font-medium">
                      {review.profiles?.full_name ?? review.profiles?.email ?? 'Guest'}
                      <span className="ml-2 font-normal text-charcoal/55">{review.bookings?.reference}</span>
                      {review.is_hidden && <span className="ml-2 rounded-full bg-charcoal/10 px-2 py-0.5 text-xs font-normal">Hidden</span>}
                    </p>
                  </div>
                  <Button variant="secondary" className="px-4 py-2" onClick={() => void toggle(review.id, !review.is_hidden)}>
                    {review.is_hidden ? 'Show publicly' : 'Hide'}
                  </Button>
                </div>
                {review.comment && <p className="mt-3 text-sm text-charcoal/80">{review.comment}</p>}
                <p className="mt-2 text-xs text-charcoal/55">{formatDateTime(review.created_at, 'Asia/Manila')}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </DashboardShell>
  )
}
