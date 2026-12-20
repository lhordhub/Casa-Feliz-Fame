import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import DashboardShell from '../../components/DashboardShell'
import SignedImage from '../../components/payment/SignedImage'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import TextField from '../../components/ui/TextField'
import { useAsync } from '../../hooks/useAsync'
import { staffNav } from '../../lib/staffNav'
import {
  deleteAccount,
  fetchPaymentAccounts,
  saveAccount,
  setAccountActive,
} from '../../services/paymentService'

function AddAccountForm({ onSaved }: { onSaved: () => void }) {
  const [provider, setProvider] = useState('')
  const [accountName, setAccountName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [instructions, setInstructions] = useState('')
  const [qr, setQr] = useState<File | null>(null)
  const [fileKey, setFileKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!provider.trim() || !accountName.trim() || !accountNumber.trim()) {
      return setError('Provider, account name and account number are required.')
    }
    setBusy(true)
    try {
      await saveAccount(
        { provider, account_name: accountName, account_number: accountNumber, instructions },
        qr,
      )
      setProvider('')
      setAccountName('')
      setAccountNumber('')
      setInstructions('')
      setQr(null)
      setFileKey((current) => current + 1)
      onSaved()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-md space-y-4 rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">Add an account</h2>
      {error && <FormAlert>{error}</FormAlert>}
      <TextField label="Provider" placeholder="GCash, Maya, BDO..." maxLength={60} value={provider} onChange={(event) => setProvider(event.target.value)} />
      <TextField label="Account name" maxLength={120} value={accountName} onChange={(event) => setAccountName(event.target.value)} />
      <TextField label="Account number" maxLength={60} value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} />
      <TextField label="Instructions (optional)" maxLength={300} value={instructions} onChange={(event) => setInstructions(event.target.value)} />
      <div>
        <label htmlFor="qr-file" className="mb-1.5 block text-sm font-medium">
          QR code image (optional)
        </label>
        <input
          key={fileKey}
          id="qr-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => setQr(event.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-4 file:rounded-xl file:border-0 file:bg-champagne file:px-4 file:py-2.5 file:text-sm file:font-medium"
        />
      </div>
      <Button type="submit" loading={busy}>
        Save account
      </Button>
    </form>
  )
}

export default function PaymentAccounts() {
  const [version, setVersion] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(() => fetchPaymentAccounts(true).then((rows) => ({ rows, version })), [version])
  const state = useAsync(load)
  const refresh = () => setVersion((current) => current + 1)

  async function act(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
      refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    }
  }

  return (
    <DashboardShell title="Payment accounts" nav={staffNav('superhost')}>
      <p className="mb-6 max-w-2xl text-sm text-charcoal/70">
        Guests who choose online payment see the active accounts below, then upload their proof.
      </p>
      {error && (
        <div className="mb-4 max-w-lg">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
        <div>
          {state.status === 'loading' && <p className="text-sm text-charcoal/60">Loading...</p>}
          {state.status === 'error' && <FormAlert>{state.message}</FormAlert>}
          {state.status === 'ready' && state.data.rows.length === 0 && (
            <p className="rounded-2xl border border-dashed border-champagne p-10 text-center text-sm text-charcoal/70">
              No accounts yet. Add your first one.
            </p>
          )}
          {state.status === 'ready' && state.data.rows.length > 0 && (
            <ul className="space-y-4">
              {state.data.rows.map((account) => (
                <li key={account.id} className="rounded-2xl border border-champagne bg-white/60 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {account.provider}{' '}
                        {!account.is_active && (
                          <span className="ml-2 rounded-full bg-charcoal/10 px-2 py-0.5 text-xs font-normal">Hidden</span>
                        )}
                      </p>
                      <p className="text-sm">{account.account_name}</p>
                      <p className="text-sm font-medium tracking-wide">{account.account_number}</p>
                      {account.instructions && <p className="mt-1 text-sm text-charcoal/70">{account.instructions}</p>}
                    </div>
                    {account.qr_path && (
                      <SignedImage bucket="payment-qr" path={account.qr_path} alt={`${account.provider} QR code`} className="h-28 w-28" />
                    )}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button variant="secondary" className="px-4 py-2" onClick={() => act(() => setAccountActive(account.id, !account.is_active))}>
                      {account.is_active ? 'Hide from guests' : 'Show to guests'}
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-4 py-2"
                      onClick={() => {
                        if (window.confirm(`Delete the ${account.provider} account?`)) void act(() => deleteAccount(account.id))
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <AddAccountForm onSaved={refresh} />
      </div>
    </DashboardShell>
  )
}
