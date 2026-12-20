import { KeyRound } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import CredentialsForm from './CredentialsForm'

export default function SignInDetailsCard() {
  const { profile } = useAuth()

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-eucalyptus text-charcoal">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-semibold">Username and password</h2>
          <p className="text-sm text-charcoal/60">
            {profile?.username
              ? `Your username is ${profile.username}`
              : 'Set these to sign in without Google'}
          </p>
        </div>
      </div>

      <div className="mt-5 max-w-md">
        <CredentialsForm mode="settings" />
      </div>
    </section>
  )
}
