import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import TextField from '../ui/TextField'
import { searchPlaces, updateLocation } from '../../services/adminService'
import type { GeocodeResult } from '../../services/adminService'
import type { Property } from '../../types/property'
import LocationPicker, { MAPBOX_TOKEN } from './LocationPicker'

function parseCoordinate(value: string, min: number, max: number) {
  if (!value.trim()) return null
  const number = Number(value)
  return Number.isFinite(number) && number >= min && number <= max ? number : Number.NaN
}

export default function LocationEditor({ property, onSaved }: { property: Property; onSaved: () => void }) {
  const [latText, setLatText] = useState(property.latitude === null ? '' : String(property.latitude))
  const [lngText, setLngText] = useState(property.longitude === null ? '' : String(property.longitude))
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GeocodeResult[]>([])
  const [searching, setSearching] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const latitude = parseCoordinate(latText, -90, 90)
  const longitude = parseCoordinate(lngText, -180, 180)
  const pinLat = latitude !== null && !Number.isNaN(latitude) ? latitude : null
  const pinLng = longitude !== null && !Number.isNaN(longitude) ? longitude : null

  function place(lat: number, lng: number) {
    setLatText(String(lat))
    setLngText(String(lng))
    setMessage(null)
  }

  async function handleSearch(event: FormEvent) {
    event.preventDefault()
    if (!query.trim() || !MAPBOX_TOKEN) return
    setSearching(true)
    setMessage(null)
    try {
      const found = await searchPlaces(query.trim(), MAPBOX_TOKEN)
      setResults(found)
      if (found.length === 0) setMessage({ tone: 'error', text: 'No places found. Try a different search.' })
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof Error ? caught.message : 'Search failed.' })
    } finally {
      setSearching(false)
    }
  }

  async function handleSave() {
    setMessage(null)
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return setMessage({ tone: 'error', text: 'Latitude must be -90 to 90 and longitude -180 to 180.' })
    }
    if ((latitude === null) !== (longitude === null)) {
      return setMessage({ tone: 'error', text: 'Enter both latitude and longitude, or leave both empty.' })
    }
    setBusy(true)
    try {
      await updateLocation(property.id, latitude, longitude)
      setMessage({
        tone: 'success',
        text: latitude === null ? 'Location cleared.' : 'Location saved. The public map now shows this pin.',
      })
      onSaved()
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof Error ? caught.message : 'Could not save.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
      <p className="text-sm text-charcoal/70">
        Click the map or drag the pin to the exact spot. Guests see this pin next to your address on the property page.
      </p>

      {MAPBOX_TOKEN && (
        <form onSubmit={handleSearch} noValidate className="flex items-end gap-3">
          <div className="flex-1">
            <TextField label="Search for a place" placeholder="Street, barangay, landmark..." value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <Button type="submit" variant="secondary" loading={searching} disabled={!query.trim()}>
            Search
          </Button>
        </form>
      )}
      {results.length > 0 && (
        <ul className="space-y-2" aria-label="Search results">
          {results.map((result) => (
            <li key={`${result.latitude},${result.longitude}`}>
              <button
                type="button"
                onClick={() => {
                  place(Number(result.latitude.toFixed(6)), Number(result.longitude.toFixed(6)))
                  setResults([])
                }}
                className="w-full rounded-xl border border-champagne bg-white/60 px-4 py-3 text-left text-sm hover:bg-champagne/30"
              >
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      <LocationPicker latitude={pinLat} longitude={pinLng} onChange={place} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Latitude" inputMode="decimal" value={latText} onChange={(event) => setLatText(event.target.value)} />
        <TextField label="Longitude" inputMode="decimal" value={lngText} onChange={(event) => setLngText(event.target.value)} />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => void handleSave()} loading={busy}>
          Save location
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setLatText('')
            setLngText('')
          }}
        >
          Clear pin
        </Button>
      </div>
    </div>
  )
}
