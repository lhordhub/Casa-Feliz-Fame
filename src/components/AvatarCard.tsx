import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import Avatar from './Avatar'
import Button from './ui/Button'
import FormAlert from './ui/FormAlert'
import { useAuth } from '../context/useAuth'
import { AVATAR_ACCEPT, prepareAvatar } from '../lib/avatar'
import { removeAvatar, uploadAvatar } from '../services/avatarService'

export default function AvatarCard() {
  const { profile, refreshProfile } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  if (!profile) return null

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !profile) return
    setMessage(null)
    setBusy(true)
    try {
      const image = await prepareAvatar(file)
      await uploadAvatar(profile.id, image, profile.avatar_path)
      await refreshProfile()
      setMessage({ tone: 'success', text: 'Your profile photo was updated.' })
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof Error ? caught.message : 'Could not update your photo.' })
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    if (!profile) return
    setMessage(null)
    setBusy(true)
    try {
      await removeAvatar(profile.id, profile.avatar_path)
      await refreshProfile()
      setMessage({ tone: 'success', text: 'Your photo was removed.' })
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof Error ? caught.message : 'Could not remove your photo.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-6">
      <h2 className="font-display text-2xl font-semibold">Profile photo</h2>
      <p className="mt-1 text-sm text-charcoal/60">
        Choose a photo from your device. Without one, your first initial is shown.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-5">
        <Avatar subject={profile} size={96} />
        <div className="space-y-3">
          {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
          <input
            ref={input}
            type="file"
            accept={AVATAR_ACCEPT}
            onChange={handleFile}
            className="sr-only"
            aria-label="Choose a profile photo"
            tabIndex={-1}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="button" loading={busy} onClick={() => input.current?.click()}>
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {profile.avatar_path ? 'Change photo' : 'Upload photo'}
            </Button>
            {profile.avatar_path && (
              <Button type="button" variant="secondary" disabled={busy} onClick={handleRemove}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-charcoal/55">JPG, PNG or WebP. It is cropped to a square automatically.</p>
        </div>
      </div>
    </section>
  )
}
