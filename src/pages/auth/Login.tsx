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
import { readFunctionError } from '../../lib/functions'
import { supabase } from '../../lib/supabase'

function readOAuthError() {
  const params = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return params.get('error_description') ?? hash.get('error_description')
}

export default function Login() {
  const { notice, clearNotice } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(readOAuthError)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    clearNotice()
    setFormError(null)

    const nextUsernameError = username.trim() ? null : 'Username is required'
    const nextPasswordError = password ? null : 'Password is required'
    setUsernameError(nextUsernameError)
    setPasswordError(nextPasswordError)
    if (nextUsernameError || nextPasswordError) return

    setLoading(true)

    const { data, error } = await supabase.functions.invoke('username-login', {
      body: { username: username.trim(), password },
    })

    if (error || !data?.access_token || !data?.refresh_token) {
      setLoading(false)
      setFormError(await readFunctionError(error, 'Invalid username or password'))
      return
    }

    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    })

    if (sessionError) {
      setLoading(false)
      setFormError('Invalid username or password')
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
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={usernameError}
        />

        <PasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
        />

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
