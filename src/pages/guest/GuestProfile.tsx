import { useState } from 'react'
import type { FormEvent } from 'react'
import AvatarCard from '../../components/AvatarCard'
import DashboardShell from '../../components/DashboardShell'
import GoogleAccountsCard from '../../components/GoogleAccountsCard'
import PasskeyCard from '../../components/PasskeyCard'
import SignInDetailsCard from '../../components/SignInDetailsCard'
import Button from '../../components/ui/Button'
import FormAlert from '../../components/ui/FormAlert'
import TextField from '../../components/ui/TextField'
import { useAuth } from '../../context/useAuth'
import { GUEST_NAV } from '../../lib/guestNav'
import { updateOwnProfile } from '../../services/bookingService'

function PersonalInfoCard() {
  const { profile, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!profile) return
    setMessage(null)
    setSaving(true)
    try {
      await updateOwnProfile(profile.id, fullName, phone)
      await refreshProfile()
      setMessage({ tone: 'success', text: 'Your details were saved.' })
    } catch (caught) {
      setMessage({
        tone: 'error',
        text: caught instanceof Error ? caught.message : 'Could not save your details.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">Personal information</h2>
      <p className="mt-1 text-sm text-charcoal/60">Signed in as {profile?.email}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 max-w-md space-y-4">
        {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
        <TextField
          label="Full name"
          autoComplete="name"
          maxLength={120}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
        <TextField
          label="Phone number"
          type="tel"
          autoComplete="tel"
          maxLength={32}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <Button type="submit" loading={saving}>
          Save details
        </Button>
      </form>
    </section>
  )
}

export default function GuestProfile() {
  return (
    <DashboardShell title="Profile" nav={GUEST_NAV}>
      <div className="space-y-6">
        <AvatarCard />
        <PersonalInfoCard />
        <SignInDetailsCard />
        <GoogleAccountsCard />
        <PasskeyCard />
      </div>
    </DashboardShell>
  )
}
