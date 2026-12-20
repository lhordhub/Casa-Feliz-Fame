import { useCallback, useEffect, useState } from 'react'
import { Fingerprint, Trash2 } from 'lucide-react'
import { passkeysSupported, registerPasskey } from '../lib/passkey'
import { supabase } from '../lib/supabase'
import Button from './ui/Button'
import FormAlert from './ui/FormAlert'

interface PasskeyRow {
  id: string
  created_at: string
  last_used_at: string | null
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function PasskeyCard() {
  const [passkeys, setPasskeys] = useState<PasskeyRow[]>([])
  const [checking, setChecking] = useState(true)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadPasskeys = useCallback(async () => {
    const { data } = await supabase
      .from('passkeys')
      .select('id, created_at, last_used_at')
      .order('created_at', { ascending: true })
    setPasskeys((data as PasskeyRow[] | null) ?? [])
    setChecking(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    supabase
      .from('passkeys')
      .select('id, created_at, last_used_at')
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (cancelled) return
        setPasskeys((data as PasskeyRow[] | null) ?? [])
        setChecking(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleAdd() {
    setError(null)
    setSuccess(null)
    setAdding(true)
    try {
      await registerPasskey()
      setSuccess('Passkey added. You can now sign in with your fingerprint, face or device PIN.')
      await loadPasskeys()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setAdding(false)
    }
  }

  async function handleRemove(id: string) {
    setError(null)
    setSuccess(null)
    const { error: deleteError } = await supabase.from('passkeys').delete().eq('id', id)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    await loadPasskeys()
  }

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-eucalyptus text-charcoal">
          <Fingerprint className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-semibold">Fingerprint and passkeys</h2>
          <p className="text-sm text-charcoal/60">Sign in without typing a password</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {error && <FormAlert>{error}</FormAlert>}
        {success && <FormAlert tone="success">{success}</FormAlert>}

        {!passkeysSupported() ? (
          <FormAlert tone="info">This browser does not support passkeys.</FormAlert>
        ) : (
          <>
            {checking ? (
              <p className="text-sm text-charcoal/60">Checking...</p>
            ) : passkeys.length === 0 ? (
              <p className="text-sm text-charcoal/70">
                No passkeys yet. Add one on this device to sign in with your fingerprint or face.
              </p>
            ) : (
              <ul className="space-y-2">
                {passkeys.map((passkey, index) => (
                  <li
                    key={passkey.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-champagne/70 bg-ivory px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">Passkey {index + 1}</p>
                      <p className="text-xs text-charcoal/60">
                        Added {formatDate(passkey.created_at)}
                        {passkey.last_used_at ? ` · Last used ${formatDate(passkey.last_used_at)}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(passkey.id)}
                      aria-label={`Remove passkey ${index + 1}`}
                      className="rounded-lg p-2 text-charcoal/60 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <Button type="button" loading={adding} onClick={handleAdd}>
              Add a passkey on this device
            </Button>
          </>
        )}
      </div>
    </section>
  )
}
