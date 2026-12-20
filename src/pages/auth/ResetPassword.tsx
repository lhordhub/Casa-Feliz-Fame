import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/AuthLayout'
import LoadingScreen from '../../components/LoadingScreen'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import PasswordField from '../../components/ui/PasswordField'
import { useAuth } from '../../context/useAuth'
import { homePathFor } from '../../lib/roles'
import { supabase } from '../../lib/supabase'
import { validatePassword } from '../../lib/validation'

export default function ResetPassword() {
  const navigate = useNavigate()
  const { session, profile, loading: authLoading } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  if (authLoading) return <LoadingScreen />

  if (!session) {
    return (
      <AuthLayout
        title="Link expired"
        subtitle="This password reset link is invalid or has expired."
        footer={
          <Link to="/login" className="font-medium text-charcoal underline underline-offset-4">
            Back to sign in
          </Link>
        }
      >
        <Link
          to="/forgot-password"
          className="inline-flex w-full items-center justify-center rounded-xl bg-charcoal px-5 py-3 text-sm font-medium text-ivory transition-colors hover:bg-charcoal/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        >
          Request a new link
        </Link>
      </AuthLayout>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)

    const nextPasswordError = validatePassword(password)
    const nextConfirmError = password === confirm ? null : 'Passwords do not match'
    setPasswordError(nextPasswordError)
    setConfirmError(nextConfirmError)
    if (nextPasswordError || nextConfirmError) return

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (error) {
      setFormError(error.message)
      return
    }

    setDone(true)
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Choose the password you want to use.">
      {done ? (
        <div className="space-y-5">
          <FormAlert tone="success">Your password has been updated.</FormAlert>
          <Button
            className="w-full"
            onClick={() => navigate(profile ? homePathFor(profile.role) : '/login', { replace: true })}
          >
            Continue
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && <FormAlert>{formError}</FormAlert>}

          <PasswordField
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={passwordError}
            hint="Use any password you like, at least 6 characters."
          />

          <PasswordField
            label="Confirm new password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={confirmError}
          />

          <Button type="submit" loading={loading} className="w-full">
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
