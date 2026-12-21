import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'

export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined

const DEFAULT_CENTER: [number, number] = [124.0, 9.65]

interface MapHandle {
  remove: () => void
  flyTo: (options: { center: [number, number]; zoom?: number }) => void
}

interface MarkerHandle {
  setLngLat: (value: [number, number]) => unknown
  addTo: (map: unknown) => unknown
  remove: () => void
}

export default function LocationPicker({
  latitude,
  longitude,
  onChange,
}: {
  latitude: number | null
  longitude: number | null
  onChange: (latitude: number, longitude: number) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapHandle | null>(null)
  const markerRef = useRef<MarkerHandle | null>(null)
  const onChangeRef = useRef(onChange)
  const initial = useRef({ latitude, longitude })
  const [failed, setFailed] = useState(false)
  const enabled = Boolean(MAPBOX_TOKEN) && !failed

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!enabled || !container.current) return
    let cancelled = false

    Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
      .then(([module]) => {
        if (cancelled || !container.current) return
        const mapboxgl = module.default
        mapboxgl.accessToken = MAPBOX_TOKEN as string

        const { latitude: startLat, longitude: startLng } = initial.current
        const start: [number, number] = startLat !== null && startLng !== null ? [startLng, startLat] : DEFAULT_CENTER
        const map = new mapboxgl.Map({
          container: container.current,
          style: 'mapbox://styles/mapbox/streets-v12',
          center: start,
          zoom: startLat !== null ? 15 : 9,
        })
        mapRef.current = map as unknown as MapHandle
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
        map.on('error', () => {
          if (!cancelled) setFailed(true)
        })

        const marker = new mapboxgl.Marker({ color: '#343A36', draggable: true })
        markerRef.current = marker as unknown as MarkerHandle
        if (startLat !== null && startLng !== null) marker.setLngLat([startLng, startLat]).addTo(map)

        marker.on('dragend', () => {
          const point = marker.getLngLat()
          onChangeRef.current(Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6)))
        })
        map.on('click', (event) => {
          marker.setLngLat(event.lngLat).addTo(map)
          onChangeRef.current(Number(event.lngLat.lat.toFixed(6)), Number(event.lngLat.lng.toFixed(6)))
        })
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
      markerRef.current?.remove()
      mapRef.current?.remove()
      markerRef.current = null
      mapRef.current = null
    }
  }, [enabled])

  useEffect(() => {
    const marker = markerRef.current
    const map = mapRef.current
    if (!marker || !map || latitude === null || longitude === null) return
    marker.setLngLat([longitude, latitude])
    marker.addTo(map)
    map.flyTo({ center: [longitude, latitude], zoom: 15 })
  }, [latitude, longitude])

  if (!enabled) {
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-2 rounded-2xl border border-champagne bg-eucalyptus/50 p-6 text-center text-charcoal/70">
        <MapPin className="h-8 w-8" aria-hidden="true" />
        <p className="text-sm font-medium">
          {MAPBOX_TOKEN ? 'The map could not load.' : 'Map is not set up yet.'}
        </p>
        <p className="max-w-sm text-xs">
          {MAPBOX_TOKEN
            ? 'You can still enter the latitude and longitude below.'
            : 'Add VITE_MAPBOX_TOKEN to your environment variables, or enter the latitude and longitude below.'}
        </p>
      </div>
    )
  }

  return (
    <div
      ref={container}
      role="region"
      aria-label="Map: click or drag the pin to set the property location"
      className="h-80 overflow-hidden rounded-2xl border border-champagne"
    />
  )
}
