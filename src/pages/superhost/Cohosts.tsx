import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import DashboardShell from '../../components/DashboardShell'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import TextField from '../../components/ui/TextField'
import { useAsync } from '../../hooks/useAsync'
import { staffNav } from '../../lib/staffNav'
import { addCohost, fetchCohosts, removeCohost, setCohostActive } from '../../services/adminService'

export default function Cohosts() {
  const [version, setVersion] = useState(0)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const load = useCallback(() => fetchCohosts().then((rows) => ({ rows, version })), [version])
  const state = useAsync(load)

  async function run(action: () => Promise<void>, success?: string) {
    setMessage(null)
    try {
      await action()
      if (success) setMessage({ tone: 'success', text: success })
      setVersion((value) => value + 1)
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof Error ? caught.message : 'Something went wrong.' })
    }
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    if (!email.trim()) return setMessage({ tone: 'error', text: 'Enter the co-host email.' })
    setBusy(true)
    await run(async () => {
      await addCohost(email)
      setEmail('')
    }, 'Co-host added. They can now sign in and open the co-host dashboard.')
    setBusy(false)
  }

  return (
    <DashboardShell title="Co-hosts" nav={staffNav('superhost')}>
      <p className="mb-6 max-w-2xl text-sm text-charcoal/70">
        Co-hosts can approve bookings, verify payments, scan QR codes and check guests in or out. They cannot
        change the property, prices, payment accounts or co-hosts. The person must sign in with Google once
        before you can add them.
      </p>
      {message && <div className="mb-6 max-w-lg"><FormAlert tone={message.tone}>{message.text}</FormAlert></div>}

      <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
        <div>
          {state.status === 'loading' && <p className="text-sm text-charcoal/60" role="status">Loading...</p>}
          {state.status === 'error' && <FormAlert>{state.message}</FormAlert>}
          {state.status === 'ready' && state.data.rows.length === 0 && (
            <p className="rounded-2xl border border-dashed border-champagne p-10 text-center text-sm text-charcoal/70">
              No co-hosts yet.
            </p>
          )}
          {state.status === 'ready' && state.data.rows.length > 0 && (
            <ul className="space-y-3">
              {state.data.rows.map((cohost) => (
                <li key={cohost.id} className="rounded-2xl border border-champagne bg-white/60 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">
                        {cohost.full_name ?? cohost.email}
                        {!cohost.is_active && (
                          <span className="ml-2 rounded-full bg-charcoal/10 px-2 py-0.5 text-xs font-normal">Deactivated</span>
                        )}
                      </p>
                      <p className="text-sm text-charcoal/60">{cohost.email}{cohost.phone ? `, ${cohost.phone}` : ''}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        className="px-4 py-2"
                        onClick={() => void run(() => setCohostActive(cohost.id, !cohost.is_active))}
                      >
                        {cohost.is_active ? 'Deactivate' : 'Reactivate'}
                      </Button>
                      <Button
                        variant="secondary"
                        className="px-4 py-2"
                        onClick={() => {
                          if (window.confirm(`Remove ${cohost.email} as a co-host?`)) void run(() => removeCohost(cohost.id))
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form onSubmit={handleAdd} noValidate className="w-full max-w-sm space-y-4 rounded-2xl border border-champagne bg-white/60 p-6 lg:w-80">
          <h2 className="font-display text-2xl font-semibold">Add a co-host</h2>
          <TextField label="Their Google email" type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} />
          <Button type="submit" loading={busy}>Add co-host</Button>
        </form>
      </div>
    </DashboardShell>
  )
}
