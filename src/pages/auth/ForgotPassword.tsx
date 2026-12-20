import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/AuthLayout'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import TextField from '../../components/ui/TextField'
import { supabase } from '../../lib/supabase'
import { validateEmail } from '../../lib/validation'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)

    const error = validateEmail(email)
    setEmailError(error)
    if (error) return

    setLoading(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      { redirectTo: `${window.location.origin}/reset-password` },
    )
    setLoading(false)

    if (resetError) {
      setFormError(resetError.message)
      return
    }

    setSent(true)
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we will send you a reset link."
      footer={
        <Link to="/login" className="font-medium text-charcoal underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <FormAlert tone="success">
          If an account exists for <strong>{email.trim()}</strong>, a password reset link is on
          its way. Check your inbox and spam folder.
        </FormAlert>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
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

          <Button type="submit" loading={loading} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
