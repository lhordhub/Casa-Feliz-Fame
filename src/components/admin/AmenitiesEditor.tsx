import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextField from '../ui/TextField'
import { useAsync } from '../../hooks/useAsync'
import { addAmenity, fetchAmenityCatalog, setPropertyAmenity } from '../../services/adminService'

export default function AmenitiesEditor({ propertyId }: { propertyId: string }) {
  const [version, setVersion] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const load = useCallback(() => fetchAmenityCatalog(propertyId).then((data) => ({ ...data, version })), [propertyId, version])
  const state = useAsync(load)

  async function toggle(amenityId: string, enabled: boolean) {
    setError(null)
    try {
      await setPropertyAmenity(propertyId, amenityId, enabled)
      setVersion((value) => value + 1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update.')
    }
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await addAmenity(propertyId, name)
      setName('')
      setVersion((value) => value + 1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not add.')
    }
  }

  if (state.status === 'loading') return <p className="text-sm text-charcoal/60">Loading amenities...</p>
  if (state.status === 'error') return <FormAlert>{state.message}</FormAlert>

  return (
    <div className="max-w-3xl space-y-6">
      {error && <FormAlert>{error}</FormAlert>}
      <p className="text-sm text-charcoal/70">Tick what the property really offers. Only ticked amenities appear on the public site.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {state.data.amenities.map((amenity) => {
          const checked = state.data.selected.has(amenity.id)
          return (
            <li key={amenity.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-champagne bg-white/60 px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => void toggle(amenity.id, event.target.checked)}
                  className="h-4 w-4 accent-charcoal"
                />
                {amenity.name}
              </label>
            </li>
          )
        })}
      </ul>
      <form onSubmit={handleAdd} noValidate className="flex max-w-md items-end gap-3">
        <div className="flex-1">
          <TextField label="Add another amenity" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <Button type="submit" variant="secondary" disabled={!name.trim()}>
          Add
        </Button>
      </form>
    </div>
  )
}
