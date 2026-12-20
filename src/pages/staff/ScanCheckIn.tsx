import { useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'
import DashboardShell from '../../components/DashboardShell'
import QrScanner from '../../components/qr/QrScanner'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import TextField from '../../components/ui/TextField'
import { useAuth } from '../../context/useAuth'
import { formatDate, plural } from '../../lib/format'
import { parseToken } from '../../lib/qr'
import { staffNav } from '../../lib/staffNav'
import { checkInWithToken, previewCheckin } from '../../services/checkinService'
import type { CheckinPreview, CheckinResult } from '../../services/checkinService'

type Stage =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'preview'; token: string; preview: CheckinPreview }
  | { kind: 'done'; result: CheckinResult }

export default function ScanCheckIn() {
  const { profile } = useAuth()
  const [stage, setStage] = useState<Stage>({ kind: 'idle' })
  const [error, setError] = useState<string | null>(null)
  const [manual, setManual] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [scannerKey, setScannerKey] = useState(0)

  async function handleCode(text: string) {
    const token = parseToken(text)
    setError(null)
    if (!token) {
      setError('That is not a Casa Feliz check-in code.')
      setStage({ kind: 'idle' })
      setScannerKey((value) => value + 1)
      return
    }
    setStage({ kind: 'loading' })
    try {
      setStage({ kind: 'preview', token, preview: await previewCheckin(token) })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
      setStage({ kind: 'idle' })
      setScannerKey((value) => value + 1)
    }
  }

  async function confirm(token: string) {
    setConfirming(true)
    setError(null)
    try {
      setStage({ kind: 'done', result: await checkInWithToken(token) })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
      setStage({ kind: 'idle' })
      setScannerKey((value) => value + 1)
    } finally {
      setConfirming(false)
    }
  }

  function reset() {
    setError(null)
    setManual('')
    setStage({ kind: 'idle' })
    setScannerKey((value) => value + 1)
  }

  function handleManual(event: FormEvent) {
    event.preventDefault()
    void handleCode(manual)
  }

  return (
    <DashboardShell title="Scan check-in" nav={staffNav(profile?.role ?? 'co_host')}>
      {error && (
        <div className="mb-6 max-w-lg">
          <FormAlert>{error}</FormAlert>
        </div>
      )}

      {stage.kind === 'idle' && (
        <div className="grid gap-10 lg:grid-cols-2">
          <QrScanner key={scannerKey} onDetect={(text) => void handleCode(text)} />
          <form onSubmit={handleManual} noValidate className="max-w-md space-y-4 self-start">
            <h2 className="font-display text-2xl font-semibold">Enter the code manually</h2>
            <TextField
              label="Guest code"
              placeholder="Paste the code shown under the guest's QR"
              value={manual}
              onChange={(event) => setManual(event.target.value)}
            />
            <Button type="submit" variant="secondary" disabled={!manual.trim()}>
              Look up
            </Button>
          </form>
        </div>
      )}

      {stage.kind === 'loading' && (
        <p className="text-sm text-charcoal/60" role="status">
          Checking the code...
        </p>
      )}

      {stage.kind === 'preview' && (
        <div className="max-w-lg space-y-5 rounded-3xl border border-champagne bg-white/70 p-6">
          <div>
            <p className="text-xs font-medium tracking-wide text-charcoal/55">{stage.preview.reference}</p>
            <p className="mt-1 font-display text-3xl font-semibold">{stage.preview.guest_name}</p>
            <p className="text-sm text-charcoal/60">{stage.preview.guest_email}</p>
          </div>
          <p className="text-sm">
            {formatDate(stage.preview.check_in)} to {formatDate(stage.preview.check_out)},{' '}
            {plural(stage.preview.nights, 'night')}, {plural(stage.preview.guest_count, 'guest')}
          </p>
          {stage.preview.can_check_in ? (
            <FormAlert tone="success">Approved and paid. Ready to check in.</FormAlert>
          ) : (
            <FormAlert>{stage.preview.reason}</FormAlert>
          )}
          <div className="flex flex-wrap gap-2">
            {stage.preview.can_check_in && (
              <Button loading={confirming} onClick={() => void confirm(stage.token)}>
                Confirm check-in
              </Button>
            )}
            <Button variant="secondary" disabled={confirming} onClick={reset}>
              {stage.preview.can_check_in ? 'Cancel' : 'Scan another'}
            </Button>
          </div>
        </div>
      )}

      {stage.kind === 'done' && (
        <div className="max-w-lg space-y-5 rounded-3xl border border-sage bg-eucalyptus/50 p-6">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          <div>
            <p className="font-display text-3xl font-semibold">{stage.result.guest_name} is checked in</p>
            <p className="mt-1 text-sm text-charcoal/70">
              {stage.result.reference}, {plural(stage.result.guest_count, 'guest')}, until{' '}
              {formatDate(stage.result.check_out)}
            </p>
          </div>
          <Button onClick={reset}>Scan next guest</Button>
        </div>
      )}
    </DashboardShell>
  )
}
