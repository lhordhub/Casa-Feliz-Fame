import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/AuthLayout'
import AuthDivider from '../../components/auth/AuthDivider'
import GoogleButton from '../../components/auth/GoogleButton'
import PasskeyLoginButton from '../../components/auth/PasskeyLoginButton'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import PasswordField from '../../components/ui/PasswordField'
import TextField from '../../components/ui/TextField'
import { useAuth } from '../../context/useAuth'
import { supabase } from '../../lib/supabase'
import { validateEmail } from '../../lib/validation'

function readOAuthError() {
  const params = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return params.get('error_description') ?? hash.get('error_description')
}

export default function Login() {
  const { notice, clearNotice } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(readOAuthError)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    clearNotice()
    setFormError(null)

    const nextEmailError = validateEmail(email)
    const nextPasswordError = password ? null : 'Password is required'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    if (nextEmailError || nextPasswordError) return

    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })

    if (error) {
      setLoading(false)
      setFormError(
        /not confirmed/i.test(error.message)
          ? 'Please confirm your email address first. Check your inbox for the confirmation link.'
          : 'Invalid email or password.',
      )
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your stay at Casa Feliz @ Fame."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-charcoal underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {notice && <FormAlert tone="info">{notice}</FormAlert>}
        {formError && <FormAlert>{formError}</FormAlert>}

        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
          placeholder="you@example.com"
        />

        <PasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm text-charcoal/70 underline underline-offset-4 hover:text-charcoal"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" loading={loading} className="w-full">
          Sign in
        </Button>

        <AuthDivider label="or" />

        <div className="space-y-3">
          <GoogleButton onError={setFormError} />
          <PasskeyLoginButton onError={setFormError} />
        </div>
      </form>
    </AuthLayout>
  )
}
