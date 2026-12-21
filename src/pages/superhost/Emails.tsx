import { useCallback, useState } from 'react'
import DashboardShell from '../../components/DashboardShell'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import { useAuth } from '../../context/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { formatDateTime } from '../../lib/format'
import { staffNav } from '../../lib/staffNav'
import { fetchEmailLogs, sendTestEmail } from '../../services/emailService'

export default function Emails() {
  const { profile } = useAuth()
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const load = useCallback(() => fetchEmailLogs().then((rows) => ({ rows, version })), [version])
  const state = useAsync(load)

  async function handleTest() {
    setBusy(true)
    setMessage(null)
    try {
      await sendTestEmail()
      setMessage({ tone: 'success', text: `Test email sent to ${profile?.email}. Check your inbox.` })
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof Error ? caught.message : 'The test failed.' })
    } finally {
      setBusy(false)
      setVersion((value) => value + 1)
    }
  }

  return (
    <DashboardShell title="Emails" nav={staffNav('superhost')}>
      <p className="mb-6 max-w-2xl text-sm text-charcoal/70">
        Guests get emails when they book, when you approve or reject, when payments and refunds change, and when they
        cancel. You get an email for new bookings, payment proofs and cancellations. Use the test to confirm Gmail is
        connected.
      </p>
      {message && <div className="mb-6 max-w-lg"><FormAlert tone={message.tone}>{message.text}</FormAlert></div>}
      <Button onClick={() => void handleTest()} loading={busy}>
        Send a test email to me
      </Button>

      <div className="mt-8">
        {state.status === 'loading' && <p className="text-sm text-charcoal/60" role="status">Loading...</p>}
        {state.status === 'error' && <div className="max-w-lg"><FormAlert>{state.message}</FormAlert></div>}
        {state.status === 'ready' && state.data.rows.length === 0 && (
          <p className="rounded-2xl border border-dashed border-champagne p-10 text-center text-sm text-charcoal/70">
            No emails sent yet.
          </p>
        )}
        {state.status === 'ready' && state.data.rows.length > 0 && (
          <ul className="space-y-3">
            {state.data.rows.map((log) => (
              <li key={log.id} className="rounded-2xl border border-champagne bg-white/60 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{log.event.split(':')[0].replace(/_/g, ' ')}</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${log.status === 'sent' ? 'bg-eucalyptus' : 'bg-red-100 text-red-800'}`}>
                    {log.status === 'sent' ? 'Sent' : 'Failed'}
                  </span>
                </div>
                <p className="mt-1 text-charcoal/60">
                  {log.recipient}, {formatDateTime(log.created_at, 'Asia/Manila')}
                </p>
                {log.error && <p className="mt-1 text-red-700">{log.error}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardShell>
  )
}
