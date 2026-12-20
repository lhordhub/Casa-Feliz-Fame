import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import DashboardShell from '../../components/DashboardShell'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import TextField from '../../components/ui/TextField'
import { useAuth } from '../../context/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { todayIn } from '../../lib/dates'
import { formatDate } from '../../lib/format'
import { staffNav } from '../../lib/staffNav'
import { addBlock, deleteBlock, fetchBlocks, fetchProperty } from '../../services/adminService'

export default function Availability() {
  const { profile } = useAuth()
  const [version, setVersion] = useState(0)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(
    () => Promise.all([fetchProperty(), fetchBlocks()]).then(([property, blocks]) => ({ property, blocks, version })),
    [version],
  )
  const state = useAsync(load)

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    if (state.status !== 'ready' || !profile) return
    setError(null)
    if (!start || !end) return setError('Choose the first and last date to block.')
    if (end < start) return setError('The last date cannot be before the first date.')
    setBusy(true)
    try {
      await addBlock(state.data.property.id, profile.id, start, end, reason)
      setStart('')
      setEnd('')
      setReason('')
      setVersion((value) => value + 1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not block those dates.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id: string) {
    setError(null)
    try {
      await deleteBlock(id)
      setVersion((value) => value + 1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove the block.')
    }
  }

  const today = state.status === 'ready' ? todayIn(state.data.property.timezone) : ''

  return (
    <DashboardShell title="Availability" nav={staffNav('superhost')}>
      <p className="mb-6 max-w-2xl text-sm text-charcoal/70">
        Block dates when the property is not available, such as maintenance or personal use. Guests cannot book
        blocked nights. You cannot block dates that already have a pending, approved or checked-in booking.
      </p>
      {error && <div className="mb-6 max-w-lg"><FormAlert>{error}</FormAlert></div>}
      {state.status === 'loading' && <p className="text-sm text-charcoal/60" role="status">Loading...</p>}
      {state.status === 'error' && <div className="max-w-lg"><FormAlert>{state.message}</FormAlert></div>}
      {state.status === 'ready' && (
        <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            {state.data.blocks.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-champagne p-10 text-center text-sm text-charcoal/70">
                No blocked dates.
              </p>
            ) : (
              <ul className="space-y-3">
                {state.data.blocks.map((block) => (
                  <li key={block.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne bg-white/60 p-4">
                    <div>
                      <p className="font-medium">
                        {block.start_date === block.end_date
                          ? formatDate(block.start_date)
                          : `${formatDate(block.start_date)} to ${formatDate(block.end_date)}`}
                      </p>
                      {block.reason && <p className="text-sm text-charcoal/60">{block.reason}</p>}
                    </div>
                    <Button variant="secondary" className="px-4 py-2" onClick={() => void handleDelete(block.id)}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <form onSubmit={handleAdd} noValidate className="w-full max-w-sm space-y-4 rounded-2xl border border-champagne bg-white/60 p-6 lg:w-80">
            <h2 className="font-display text-2xl font-semibold">Block dates</h2>
            <TextField label="First blocked night" type="date" min={today} value={start} onChange={(event) => setStart(event.target.value)} />
            <TextField label="Last blocked night" type="date" min={start || today} value={end} onChange={(event) => setEnd(event.target.value)} />
            <TextField label="Reason (optional)" maxLength={160} value={reason} onChange={(event) => setReason(event.target.value)} />
            <Button type="submit" loading={busy}>Block dates</Button>
          </form>
        </div>
      )}
    </DashboardShell>
  )
}
