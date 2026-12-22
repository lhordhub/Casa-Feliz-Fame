import { useCallback, useEffect, useState } from 'react'
import type { UserIdentity } from '@supabase/supabase-js'
import { Link2, Unlink } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { GoogleLogo } from './auth/GoogleButton'
import Button from './ui/Button'
import FormAlert from './ui/FormAlert'

const FLAG = 'cf_linking_google'

function describeError(code: string | null, description: string | null) {
  const text = `${code ?? ''} ${description ?? ''}`.toLowerCase()
  if (text.includes('already') && (text.includes('identity') || text.includes('linked'))) {
    return 'That Google account is already linked to another Casa Feliz account. Use a different Google account.'
  }
  if (text.includes('manual_linking_disabled') || text.includes('manual linking')) {
    return 'Linking Google accounts is not available right now. Please contact the Superhost.'
  }
  return 'We could not link that Google account. Please try again.'
}

function formatDate(iso: string | undefined) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
}

function readReturn(): { tone: 'success' | 'error'; text: string } | null {
  const merged = new URLSearchParams(window.location.search)
  new URLSearchParams(window.location.hash.replace(/^#/, '')).forEach((value, key) => merged.set(key, value))
  const code = merged.get('error_code') ?? merged.get('error')
  const description = merged.get('error_description')
  if (code || description) return { tone: 'error', text: describeError(code, description) }
  try {
    if (sessionStorage.getItem(FLAG) === '1') return { tone: 'success', text: 'Your Google account was linked.' }
  } catch {
    return null
  }
  return null
}

export default function GoogleAccountsCard() {
  const [identities, setIdentities] = useState<UserIdentity[] | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [linking, setLinking] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(readReturn)

  const load = useCallback(async () => {
    const { data } = await supabase.auth.getUserIdentities()
    setIdentities(data?.identities ?? [])
  }, [])

  useEffect(() => {
    let cancelled = false
    supabase.auth.getUserIdentities().then(({ data }) => {
      if (!cancelled) setIdentities(data?.identities ?? [])
    })

    try {
      sessionStorage.removeItem(FLAG)
    } catch {
      void 0
    }
    if (/[?&#]error/.test(window.location.search + window.location.hash)) window.history.replaceState(null, '', window.location.pathname)
    return () => {
      cancelled = true
    }
  }, [])

  const google = (identities ?? []).filter((identity) => identity.provider === 'google')
  const canUnlink = (identities?.length ?? 0) >= 2

  async function handleLink() {
    setMessage(null)
    setLinking(true)
    try {
      sessionStorage.setItem(FLAG, '1')
    } catch {
      void 0
    }
    const { error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${window.location.pathname}`,
        queryParams: { prompt: 'select_account' },
      },
    })
    if (error) {
      try {
        sessionStorage.removeItem(FLAG)
      } catch {
        void 0
      }
      setLinking(false)
      setMessage({ tone: 'error', text: describeError(error.code ?? null, error.message) })
    }
  }

  async function handleUnlink(identity: UserIdentity) {
    const email = (identity.identity_data?.email as string | undefined) ?? 'this Google account'
    if (!window.confirm(`Unlink ${email}? You will no longer be able to sign in with it.`)) return
    setMessage(null)
    setBusyId(identity.identity_id)
    const { error } = await supabase.auth.unlinkIdentity(identity)
    setBusyId(null)
    if (error) {
      setMessage({
        tone: 'error',
        text: 'Could not unlink this account. Link another Google account first, then unlink the old one.',
      })
      return
    }
    await load()
    setMessage({ tone: 'success', text: `${email} was unlinked.` })
  }

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-eucalyptus">
          <GoogleLogo />
        </span>
        <div>
          <h2 className="font-display text-2xl font-semibold">Google accounts</h2>
          <p className="text-sm text-charcoal/60">Choose which Google accounts can sign in to this account.</p>
        </div>
      </div>

      <div className="mt-5 max-w-xl space-y-4">
        {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}

        {identities === null ? (
          <p className="text-sm text-charcoal/60" role="status">
            Loading...
          </p>
        ) : google.length === 0 ? (
          <p className="text-sm text-charcoal/65">No Google account is linked.</p>
        ) : (
          <ul className="divide-y divide-champagne/60 rounded-xl border border-champagne bg-white">
            {google.map((identity) => (
              <li key={identity.identity_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{(identity.identity_data?.email as string | undefined) ?? 'Google account'}</p>
                  <p className="text-xs text-charcoal/55">
                    {(identity.identity_data?.full_name as string | undefined) ?? 'Google'}
                    {identity.created_at ? ` · linked ${formatDate(identity.created_at)}` : ''}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="px-3 py-1.5 text-sm"
                  loading={busyId === identity.identity_id}
                  disabled={!canUnlink}
                  onClick={() => handleUnlink(identity)}
                >
                  <Unlink className="h-4 w-4" aria-hidden="true" />
                  Unlink
                </Button>
              </li>
            ))}
          </ul>
        )}

        {identities !== null && !canUnlink && google.length > 0 && (
          <p className="text-sm text-charcoal/60">
            To switch Google accounts, link the new one first. Then you can unlink the old one.
          </p>
        )}

        <Button type="button" loading={linking} onClick={handleLink}>
          <Link2 className="h-4 w-4" aria-hidden="true" />
          {google.length > 0 ? 'Link another Google account' : 'Link a Google account'}
        </Button>
      </div>
    </section>
  )
}
