import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import AuthLayout from '../../components/AuthLayout'
import AuthDivider from '../../components/auth/AuthDivider'
import GoogleButton from '../../components/auth/GoogleButton'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import PasswordField from '../../components/ui/PasswordField'
import TextField from '../../components/ui/TextField'
import { supabase } from '../../lib/supabase'
import {
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../lib/validation'

type FieldName = 'fullName' | 'email' | 'phone' | 'password' | 'confirm'
type FieldErrors = Partial<Record<FieldName, string | null>>

const DUPLICATE_MESSAGE =
  'An account with this email already exists. Try signing in instead.'

export default function Register() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)

    const next: FieldErrors = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
      phone: validatePhone(phone),
      password: validatePassword(password),
      confirm: password === confirm ? null : 'Passwords do not match',
    }
    setErrors(next)
    if (Object.values(next).some(Boolean)) return

    const cleanEmail = email.trim().toLowerCase()
    setLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { full_name: fullName.trim(), phone: phone.trim() },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })

    setLoading(false)

    if (error) {
      setFormError(/already registered/i.test(error.message) ? DUPLICATE_MESSAGE : error.message)
      return
    }

    if (data.user && data.user.identities?.length === 0) {
      setFormError(DUPLICATE_MESSAGE)
      return
    }

    if (!data.session) setConfirmationEmail(cleanEmail)
  }

  if (confirmationEmail) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle="One more step before you can sign in."
        footer={
          <Link to="/login" className="font-medium text-charcoal underline underline-offset-4">
            Back to sign in
          </Link>
        }
      >
        <div className="rounded-2xl border border-champagne bg-white/60 p-6 text-center">
          <MailCheck className="mx-auto h-10 w-10 text-sage" aria-hidden="true" />
          <p className="mt-4 text-sm leading-relaxed">
            We sent a confirmation link to <strong>{confirmationEmail}</strong>. Open it to
            activate your account, then sign in.
          </p>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Register to book and manage your stay."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-charcoal underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && <FormAlert>{formError}</FormAlert>}

        <TextField
          label="Full name"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />

        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@example.com"
        />

        <TextField
          label="Mobile number (optional)"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors.phone}
        />

        <PasswordField
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint="Use any password you like, at least 6 characters."
        />

        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />

        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>

        <AuthDivider label="or" />

        <GoogleButton onError={setFormError} />
      </form>
    </AuthLayout>
  )
}
