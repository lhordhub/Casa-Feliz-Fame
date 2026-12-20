import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/AuthLayout'
import GoogleButton from '../../components/auth/GoogleButton'
import FormAlert from '../../components/ui/FormAlert'

const steps = ['Continue with Google', 'Choose your username and password', 'Link your fingerprint or passkey']

export default function Register() {
  const [error, setError] = useState<string | null>(null)

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes three quick steps."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-charcoal underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        <ol className="space-y-3">
          {steps.map((step, index) => (
            <li key={step} className="flex items-center gap-3 text-sm">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-eucalyptus text-xs font-semibold">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        {error && <FormAlert>{error}</FormAlert>}

        <GoogleButton onError={setError} />
      </div>
    </AuthLayout>
  )
}
