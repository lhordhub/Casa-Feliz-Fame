import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import type { LngLat, RouteResult } from '../../lib/directions'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined

type MapboxModule = typeof import('mapbox-gl').default
type MapboxMap = InstanceType<MapboxModule['Map']>
type MapboxMarker = InstanceType<MapboxModule['Marker']>

const STYLES = {
  streets: 'mapbox://styles/mapbox/streets-v12',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
} as const

type StyleKey = keyof typeof STYLES

interface PropertyMapProps {
  latitude: number | null
  longitude: number | null
  address: string
  className?: string
  origin?: LngLat | null
  route?: RouteResult | null
}

function pin(color: string, dot: string) {
  const element = document.createElement('div')
  element.className = `flex h-10 w-10 items-center justify-center rounded-full border-2 border-white shadow-lg ${color}`
  const inner = document.createElement('span')
  inner.className = `block h-3 w-3 rounded-full ${dot}`
  element.appendChild(inner)
  return element
}

function applyRoute(map: MapboxMap, route: RouteResult | null) {
  if (map.getLayer('route-line')) map.removeLayer('route-line')
  if (map.getLayer('route-casing')) map.removeLayer('route-casing')
  if (map.getSource('route')) map.removeSource('route')
  if (!route) return
  map.addSource('route', {
    type: 'geojson',
    data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.coordinates } },
  })
  map.addLayer({
    id: 'route-casing',
    type: 'line',
    source: 'route',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 9 },
  })
  map.addLayer({
    id: 'route-line',
    type: 'line',
    source: 'route',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#4A6B3F', 'line-width': 5 },
  })
}

export default function PropertyMap({
  latitude,
  longitude,
  address,
  className = '',
  origin = null,
  route = null,
}: PropertyMapProps) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapboxMap | null>(null)
  const mapboxRef = useRef<MapboxModule | null>(null)
  const originMarker = useRef<MapboxMarker | null>(null)
  const routeRef = useRef<RouteResult | null>(route)
  const currentStyle = useRef<StyleKey>('streets')
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [styleKey, setStyleKey] = useState<StyleKey>('streets')
  const enabled = Boolean(TOKEN) && latitude !== null && longitude !== null && !failed

  useEffect(() => {
    routeRef.current = route
  }, [route])

  useEffect(() => {
    if (!enabled || !container.current || latitude === null || longitude === null) return
    let cancelled = false

    Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
      .then(([module]) => {
        if (cancelled || !container.current) return
        const mapboxgl = module.default
        mapboxgl.accessToken = TOKEN as string
        mapboxRef.current = mapboxgl

        const instance = new mapboxgl.Map({
          container: container.current,
          style: STYLES[currentStyle.current],
          center: [longitude, latitude],
          zoom: 14.5,
          pitch: 35,
        })
        mapRef.current = instance
        if (import.meta.env.DEV) (window as unknown as { __cfMap?: unknown }).__cfMap = instance
        instance.addControl(new mapboxgl.NavigationControl({ showCompass: true }), 'top-right')
        instance.addControl(new mapboxgl.FullscreenControl(), 'top-right')
        instance.on('error', () => {
          if (!cancelled && !instance.isStyleLoaded()) setFailed(true)
        })
        instance.on('style.load', () => {
          if (cancelled) return
          applyRoute(instance, routeRef.current)
          setReady(true)
        })

        new mapboxgl.Marker({ element: pin('bg-charcoal', 'bg-champagne') })
          .setLngLat([longitude, latitude])
          .addTo(instance)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
      originMarker.current?.remove()
      originMarker.current = null
      mapRef.current?.remove()
      mapRef.current = null
      setReady(false)
    }
  }, [enabled, latitude, longitude])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || currentStyle.current === styleKey) return
    currentStyle.current = styleKey
    map.setStyle(STYLES[styleKey])
  }, [styleKey, ready])

  useEffect(() => {
    const map = mapRef.current
    const mapboxgl = mapboxRef.current
    if (!ready || !map || !mapboxgl || latitude === null || longitude === null) return

    applyRoute(map, route)
    originMarker.current?.remove()
    originMarker.current = null

    if (origin) {
      originMarker.current = new mapboxgl.Marker({ element: pin('bg-sage', 'bg-white') })
        .setLngLat([origin.longitude, origin.latitude])
        .addTo(map)
    }

    if (route && route.coordinates.length > 0) {
      const bounds = new mapboxgl.LngLatBounds()
      route.coordinates.forEach((point) => bounds.extend(point))
      map.fitBounds(bounds, { padding: 56, duration: 900, pitch: 0, maxZoom: 16 })
    } else {
      map.easeTo({ center: [longitude, latitude], zoom: 14.5, pitch: 35, duration: 700 })
    }
  }, [route, origin, ready, latitude, longitude])

  if (!enabled) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-champagne/70 bg-eucalyptus/60 p-6 text-center text-charcoal/60 ${className}`}
      >
        <MapPin className="h-8 w-8" aria-hidden="true" />
        <p className="text-sm font-medium">{address || 'Location coming soon'}</p>
        {failed && <p className="text-xs">The map could not be loaded.</p>}
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-champagne/70 ${className}`}>
      <div
        ref={container}
        role="region"
        aria-label={`Map showing ${address || 'the property location'}`}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />
      <div className="absolute left-3 top-3 z-10 flex overflow-hidden rounded-xl border border-champagne bg-white text-xs font-medium shadow-sm">
        {(['streets', 'satellite'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setStyleKey(key)}
            aria-pressed={styleKey === key}
            className={`px-3 py-1.5 capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sage ${
              styleKey === key ? 'bg-charcoal text-ivory' : 'hover:bg-champagne/30'
            }`}
          >
            {key === 'streets' ? 'Map' : 'Satellite'}
          </button>
        ))}
      </div>
    </div>
  )
}
