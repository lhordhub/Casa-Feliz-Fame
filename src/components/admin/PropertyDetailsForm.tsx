import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextArea from '../ui/TextArea'
import TextField from '../ui/TextField'
import { updateProperty } from '../../services/adminService'
import type { Property } from '../../types/property'

function validTimeZone(zone: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

export default function PropertyDetailsForm({ property, onSaved }: { property: Property; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: property.name,
    description: property.description,
    address: property.address,
    timezone: property.timezone,
    price_per_night: String(property.price_per_night),
    cleaning_fee: String(property.cleaning_fee),
    service_fee: String(property.service_fee),
    bedrooms: String(property.bedrooms),
    beds: String(property.beds),
    bathrooms: String(property.bathrooms),
    max_guests: String(property.max_guests),
    house_rules: property.house_rules,
    checkin_instructions: property.checkin_instructions,
    checkout_instructions: property.checkout_instructions,
    checkin_time: property.checkin_time.slice(0, 5),
    checkout_time: property.checkout_time.slice(0, 5),
  })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }))

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)

    const money = (value: string) => Number(value)
    const price = money(form.price_per_night)
    const cleaning = money(form.cleaning_fee)
    const service = money(form.service_fee)
    const whole = (value: string) => Number(value)

    if (!form.name.trim()) return setMessage({ tone: 'error', text: 'The property needs a name.' })
    if (![price, cleaning, service].every((value) => Number.isFinite(value) && value >= 0)) {
      return setMessage({ tone: 'error', text: 'Price and fees must be zero or more.' })
    }
    if (![form.bedrooms, form.beds, form.bathrooms].every((value) => Number.isInteger(whole(value)) && whole(value) >= 0)) {
      return setMessage({ tone: 'error', text: 'Bedrooms, beds and bathrooms must be whole numbers.' })
    }
    if (!Number.isInteger(whole(form.max_guests)) || whole(form.max_guests) < 1) {
      return setMessage({ tone: 'error', text: 'Maximum guests must be at least 1.' })
    }
    if (!form.checkin_time || !form.checkout_time) {
      return setMessage({ tone: 'error', text: 'Set the check-in and check-out times.' })
    }
    if (!validTimeZone(form.timezone.trim())) {
      return setMessage({ tone: 'error', text: 'Enter a valid time zone, such as Asia/Manila.' })
    }

    setBusy(true)
    try {
      await updateProperty(property.id, {
        name: form.name.trim(),
        description: form.description.trim(),
        address: form.address.trim(),
        timezone: form.timezone.trim(),
        price_per_night: price,
        cleaning_fee: cleaning,
        service_fee: service,
        bedrooms: whole(form.bedrooms),
        beds: whole(form.beds),
        bathrooms: whole(form.bathrooms),
        max_guests: whole(form.max_guests),
        house_rules: form.house_rules.trim(),
        checkin_instructions: form.checkin_instructions.trim(),
        checkout_instructions: form.checkout_instructions.trim(),
        checkin_time: form.checkin_time,
        checkout_time: form.checkout_time,
      })
      setMessage({ tone: 'success', text: 'Property saved. The public website now shows these details.' })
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
        <h2 className="font-display text-2xl font-semibold">About</h2>
        <TextField label="Property name" maxLength={120} value={form.name} onChange={set('name')} />
        <TextArea label="Description" rows={6} value={form.description} onChange={set('description')} />
        <TextField label="Address" maxLength={300} value={form.address} onChange={set('address')} />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Pricing</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Price per night (PHP)" type="number" min={0} step="0.01" value={form.price_per_night} onChange={set('price_per_night')} />
          <TextField label="Cleaning fee (PHP)" type="number" min={0} step="0.01" value={form.cleaning_fee} onChange={set('cleaning_fee')} />
          <TextField label="Service fee (PHP)" type="number" min={0} step="0.01" value={form.service_fee} onChange={set('service_fee')} />
        </div>
        <p className="text-xs text-charcoal/60">Existing bookings keep the price they were made at. Guests cannot book until the price is above zero.</p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Capacity</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <TextField label="Max guests" type="number" min={1} value={form.max_guests} onChange={set('max_guests')} />
          <TextField label="Bedrooms" type="number" min={0} value={form.bedrooms} onChange={set('bedrooms')} />
          <TextField label="Beds" type="number" min={0} value={form.beds} onChange={set('beds')} />
          <TextField label="Bathrooms" type="number" min={0} value={form.bathrooms} onChange={set('bathrooms')} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Stay details</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Check-in time" type="time" value={form.checkin_time} onChange={set('checkin_time')} />
          <TextField label="Check-out time" type="time" value={form.checkout_time} onChange={set('checkout_time')} />
          <TextField label="Time zone" value={form.timezone} onChange={set('timezone')} hint="For example Asia/Manila" />
        </div>
        <TextArea label="House rules" value={form.house_rules} onChange={set('house_rules')} />
        <TextArea label="Check-in instructions" value={form.checkin_instructions} onChange={set('checkin_instructions')} />
        <TextArea label="Check-out instructions" value={form.checkout_instructions} onChange={set('checkout_instructions')} />
      </section>

      <Button type="submit" loading={busy}>
        Save property
      </Button>
    </form>
  )
}
