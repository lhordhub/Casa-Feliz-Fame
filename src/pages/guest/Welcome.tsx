import { useState } from 'react'
import { Fingerprint } from 'lucide-react'
import AuthLayout from '../../components/AuthLayout'
import CredentialsForm from '../../components/CredentialsForm'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import { useAuth } from '../../context/useAuth'
import { registerPasskey } from '../../lib/passkey'

function SignOutLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-medium text-charcoal underline underline-offset-4"
    >
      Sign out
    </button>
  )
}

function CredentialsStep() {
  const { signOut } = useAuth()

  return (
    <AuthLayout
      title="Create your sign-in"
      subtitle="Step 1 of 2. Choose a username and password."
      footer={<SignOutLink onClick={signOut} />}
    >
      <CredentialsForm mode="onboarding" />
    </AuthLayout>
  )
}

function PasskeyStep() {
  const { profile, refreshProfile, signOut } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleLink() {
    setError(null)
    setLoading(true)
    try {
      await registerPasskey()
      await refreshProfile()
    } catch (e) {
      setError((e as Error).message)
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Link your fingerprint"
      subtitle={`Step 2 of 2. Almost done, ${profile?.username ?? 'guest'}.`}
      footer={<SignOutLink onClick={signOut} />}
    >
      <div className="space-y-5">
        {error && <FormAlert>{error}</FormAlert>}

        <div className="rounded-2xl border border-champagne bg-white/60 p-6 text-center">
          <Fingerprint className="mx-auto h-12 w-12 text-sage" aria-hidden="true" />
          <p className="mt-4 text-sm leading-relaxed text-charcoal/80">
            Link a fingerprint, face or device PIN to this device. You will use it to sign in
            quickly next time.
          </p>
        </div>

        <Button type="button" loading={loading} onClick={handleLink} className="w-full">
          Link fingerprint or passkey
        </Button>
      </div>
    </AuthLayout>
  )
}

export default function Welcome() {
  const { profile } = useAuth()
  return profile?.username ? <PasskeyStep /> : <CredentialsStep />
}
