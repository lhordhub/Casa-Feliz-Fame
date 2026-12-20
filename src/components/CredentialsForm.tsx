import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabase'
import { validatePassword, validateUsername } from '../lib/validation'
import Button from './ui/Button'
import FormAlert from './ui/FormAlert'
import PasswordField from './ui/PasswordField'
import TextField from './ui/TextField'

interface CredentialsFormProps {
  mode: 'onboarding' | 'settings'
}

export default function CredentialsForm({ mode }: CredentialsFormProps) {
  const { profile, refreshProfile } = useAuth()
  const currentUsername = profile?.username ?? ''
  const passwordRequired = mode === 'onboarding' || !currentUsername

  const [username, setUsername] = useState(currentUsername)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [checked, setChecked] = useState<{ name: string; available: boolean } | null>(null)
  const [errors, setErrors] = useState<{ password?: string | null; confirm?: string | null }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const name = username.trim().toLowerCase()
  const formatError = name ? validateUsername(name) : null
  const unchanged = name === currentUsername
  const needsCheck = name !== '' && formatError === null && !unchanged

  useEffect(() => {
    if (!needsCheck) return
    let cancelled = false
    const timer = setTimeout(() => {
      supabase.rpc('username_available', { p_username: name }).then(({ data }) => {
        if (!cancelled) setChecked({ name, available: data === true })
      })
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [name, needsCheck])

  const checking = needsCheck && checked?.name !== name
  const taken = needsCheck && checked?.name === name && !checked.available
  const available = name !== '' && formatError === null && (unchanged || (checked?.name === name && checked.available))

  let usernameError: string | null = formatError
  if (taken) usernameError = 'That username is already taken'

  let usernameHint = 'Use 3-20 characters: letters, numbers or underscore.'
  if (checking) usernameHint = 'Checking availability...'
  else if (available && !unchanged) usernameHint = 'This username is available.'

  const changed = !unchanged || password !== ''

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    setSuccess(null)

    const nextUsernameError = validateUsername(name)
    const wantsPassword = passwordRequired || password !== ''
    const nextPasswordError = wantsPassword ? validatePassword(password) : null
    const nextConfirmError = wantsPassword && password !== confirm ? 'Passwords do not match' : null

    setErrors({ password: nextPasswordError, confirm: nextConfirmError })
    if (nextUsernameError || nextPasswordError || nextConfirmError || taken || !profile) {
      if (nextUsernameError) setFormError(nextUsernameError)
      return
    }

    setSaving(true)

    if (wantsPassword) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setSaving(false)
        setFormError(error.message)
        return
      }
    }

    if (!unchanged) {
      const { error } = await supabase.from('profiles').update({ username: name }).eq('id', profile.id)
      if (error) {
        setSaving(false)
        setFormError(
          error.code === '23505'
            ? 'That username is already taken'
            : 'We could not save your username. Please try again.',
        )
        return
      }
    }

    setPassword('')
    setConfirm('')
    setSuccess('Your sign-in details were saved.')
    await refreshProfile()
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && <FormAlert>{formError}</FormAlert>}
      {success && <FormAlert tone="success">{success}</FormAlert>}

      <TextField
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        error={usernameError}
        hint={usernameHint}
        maxLength={20}
      />

      <PasswordField
        label={passwordRequired ? 'Password' : 'New password'}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
        hint={
          passwordRequired
            ? 'Use any password you like, at least 6 characters.'
            : 'Leave blank to keep your current password.'
        }
      />

      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={errors.confirm}
      />

      <Button
        type="submit"
        loading={saving}
        disabled={!available || (mode === 'settings' && !changed)}
        className="w-full"
      >
        {mode === 'onboarding' ? 'Continue' : 'Save changes'}
      </Button>
    </form>
  )
}
