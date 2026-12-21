import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextField from '../ui/TextField'
import SocialIcon from '../SocialIcon'
import { normalizeUrl, readSocialLinks, safeUrl, SOCIAL_PLATFORMS } from '../../lib/socialLinks'
import type { SocialKey } from '../../lib/socialLinks'
import { updateContactLinks } from '../../services/adminService'
import type { Property } from '../../types/property'

export default function ContactLinksEditor({ property, onSaved }: { property: Property; onSaved: () => void }) {
  const saved = readSocialLinks(property.social_links)
  const [email, setEmail] = useState(property.contact_email ?? '')
  const [phone, setPhone] = useState(property.contact_phone ?? '')
  const [links, setLinks] = useState<Record<SocialKey, string>>(
    () => Object.fromEntries(SOCIAL_PLATFORMS.map(({ key }) => [key, saved[key] ?? ''])) as Record<SocialKey, string>,
  )
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setMessage({ tone: 'error', text: 'Enter a valid contact email or leave it empty.' })
    }

    const cleaned: Record<string, string> = {}
    for (const { key, label } of SOCIAL_PLATFORMS) {
      const raw = normalizeUrl(links[key])
      if (!raw) continue
      const url = safeUrl(raw)
      if (!url) return setMessage({ tone: 'error', text: `The ${label} link is not a valid web address.` })
      cleaned[key] = url
    }

    setBusy(true)
    try {
      await updateContactLinks(property.id, {
        contact_email: email.trim() || null,
        contact_phone: phone.trim() || null,
        social_links: cleaned,
      })
      setLinks(Object.fromEntries(SOCIAL_PLATFORMS.map(({ key }) => [key, cleaned[key] ?? ''])) as Record<SocialKey, string>)
      setMessage({ tone: 'success', text: 'Saved. The website footer now shows these contacts and links.' })
      onSaved()
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof Error ? caught.message : 'Could not save.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-3xl space-y-8">
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Contacts</h2>
        <p className="text-sm text-charcoal/65">Shown in the footer of every public page and on the property page.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Contact email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          <TextField label="Contact phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Links</h2>
        <p className="text-sm text-charcoal/65">Leave a field empty to hide that link from the footer.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_PLATFORMS.map(({ key, label, placeholder }) => (
            <div key={key} className="flex items-end gap-3">
              <span className="mb-2.5 text-sage" aria-hidden="true">
                <SocialIcon name={key} />
              </span>
              <div className="min-w-0 flex-1">
                <TextField
                  label={label}
                  type="url"
                  inputMode="url"
                  placeholder={placeholder}
                  value={links[key]}
                  onChange={(event) => setLinks((current) => ({ ...current, [key]: event.target.value }))}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <Button type="submit" loading={busy}>
        Save contacts and links
      </Button>
    </form>
  )
}
