import { useState } from 'react'
import type { FormEvent } from 'react'
import { Bike, Car, Footprints, Loader2, LocateFixed, Search, X } from 'lucide-react'
import { fetchRoute, formatDistance, formatDuration } from '../../lib/directions'
import type { LngLat, RouteResult, TravelMode } from '../../lib/directions'
import { searchPlaces } from '../../services/adminService'
import type { GeocodeResult } from '../../services/adminService'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined

const MODES: { value: TravelMode; label: string; icon: typeof Car }[] = [
  { value: 'driving', label: 'Drive', icon: Car },
  { value: 'cycling', label: 'Cycle', icon: Bike },
  { value: 'walking', label: 'Walk', icon: Footprints },
]

interface RoutePlannerProps {
  destination: LngLat
  onChange: (origin: LngLat | null, route: RouteResult | null) => void
}

interface Origin extends LngLat {
  label: string
}

export default function RoutePlanner({ destination, onChange }: RoutePlannerProps) {
  const [mode, setMode] = useState<TravelMode>('driving')
  const [origin, setOrigin] = useState<Origin | null>(null)
  const [route, setRoute] = useState<RouteResult | null>(null)
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!TOKEN) return null

  const compute = async (from: Origin, travel: TravelMode) => {
    setBusy(true)
    setError(null)
    try {
      const result = await fetchRoute(from, destination, travel, TOKEN)
      setRoute(result)
      onChange(from, result)
    } catch (caught) {
      setRoute(null)
      onChange(from, null)
      setError(caught instanceof Error ? caught.message : 'Directions are unavailable right now.')
    } finally {
      setBusy(false)
    }
  }

  const chooseOrigin = (from: Origin) => {
    setOrigin(from)
    setSuggestions([])
    void compute(from, mode)
  }

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setError('Your browser cannot share your location. Search for your starting point instead.')
      return
    }
    setBusy(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        chooseOrigin({ latitude: position.coords.latitude, longitude: position.coords.longitude, label: 'Your location' })
      },
      (failure) => {
        setBusy(false)
        setError(
          failure.code === failure.PERMISSION_DENIED
            ? 'Location permission was denied. Allow it in your browser settings, or search for your starting point.'
            : 'We could not find your location. Search for your starting point instead.',
        )
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    )
  }

  const search = async (event: FormEvent) => {
    event.preventDefault()
    if (query.trim().length < 3) {
      setError('Type at least 3 letters of your starting place.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const results = await searchPlaces(query.trim(), TOKEN)
      setSuggestions(results)
      if (results.length === 0) setError('No places found. Try a nearby landmark or town name.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Search is unavailable right now.')
    } finally {
      setBusy(false)
    }
  }

  const changeMode = (next: TravelMode) => {
    setMode(next)
    if (origin) void compute(origin, next)
  }

  const clear = () => {
    setOrigin(null)
    setRoute(null)
    setError(null)
    setQuery('')
    setSuggestions([])
    onChange(null, null)
  }

  return (
    <div className="mt-4 rounded-2xl border border-champagne/70 bg-white/60 p-5">
      <h3 className="font-display text-xl font-semibold">Get directions</h3>
      <p className="mt-1 text-sm text-charcoal/65">See the route from where you are to the property.</p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-charcoal px-4 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-charcoal/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:opacity-60"
        >
          <LocateFixed className="h-4 w-4" aria-hidden="true" />
          Use my location
        </button>
        <form onSubmit={search} className="flex flex-1 gap-2">
          <label className="sr-only" htmlFor="route-from">
            Starting place
          </label>
          <input
            id="route-from"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Or type a starting place"
            className="min-w-0 flex-1 rounded-xl border border-champagne bg-white px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
          />
          <button
            type="submit"
            disabled={busy}
            aria-label="Search starting place"
            className="inline-flex items-center justify-center rounded-xl border border-champagne px-3 hover:bg-champagne/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-60"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      {suggestions.length > 0 && (
        <ul className="mt-2 divide-y divide-champagne/60 overflow-hidden rounded-xl border border-champagne bg-white text-sm">
          {suggestions.map((place) => (
            <li key={`${place.longitude},${place.latitude}`}>
              <button
                type="button"
                onClick={() => chooseOrigin({ ...place })}
                className="w-full px-3 py-2.5 text-left hover:bg-eucalyptus/40 focus-visible:bg-eucalyptus/40 focus-visible:outline-none"
              >
                {place.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-champagne/40 px-3 py-2 text-sm">
          {error}
        </p>
      )}

      {busy && (
        <p className="mt-3 flex items-center gap-2 text-sm text-charcoal/65" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Finding the route...
        </p>
      )}

      {origin && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Travel mode" className="flex overflow-hidden rounded-xl border border-champagne text-sm">
              {MODES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeMode(value)}
                  aria-pressed={mode === value}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage ${
                    mode === value ? 'bg-charcoal text-ivory' : 'hover:bg-champagne/30'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-charcoal/70 hover:bg-champagne/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear route
            </button>
          </div>

          {route && (
            <>
              <p className="mt-4 text-sm text-charcoal/65">From {origin.label}</p>
              <p className="font-display text-2xl font-semibold">
                {formatDuration(route.duration)} <span className="text-base font-normal text-charcoal/65">({formatDistance(route.distance)})</span>
              </p>
              <ol className="mt-3 divide-y divide-champagne/60 rounded-xl border border-champagne bg-white text-sm">
                {route.steps.map((step, index) => (
                  <li key={`${index}-${step.instruction}`} className="flex items-start justify-between gap-4 px-3 py-2.5">
                    <span>
                      <span className="mr-2 text-charcoal/45">{index + 1}.</span>
                      {step.instruction}
                    </span>
                    {step.distance > 0 && <span className="shrink-0 text-charcoal/60">{formatDistance(step.distance)}</span>}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}
    </div>
  )
}
