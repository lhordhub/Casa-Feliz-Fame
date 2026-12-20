import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined

interface PropertyMapProps {
  latitude: number | null
  longitude: number | null
  address: string
  className?: string
}

export default function PropertyMap({ latitude, longitude, address, className = '' }: PropertyMapProps) {
  const container = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const enabled = Boolean(TOKEN) && latitude !== null && longitude !== null && !failed

  useEffect(() => {
    if (!enabled || !container.current || latitude === null || longitude === null) return
    let cancelled = false
    let map: { remove: () => void } | undefined

    Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
      .then(([module]) => {
        if (cancelled || !container.current) return
        const mapboxgl = module.default
        mapboxgl.accessToken = TOKEN as string

        const instance = new mapboxgl.Map({
          container: container.current,
          style: 'mapbox://styles/mapbox/light-v11',
          center: [longitude, latitude],
          zoom: 14,
        })
        map = instance
        instance.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
        instance.on('error', () => {
          if (!cancelled) setFailed(true)
        })

        const marker = document.createElement('div')
        marker.className =
          'flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-charcoal shadow-lg'
        marker.innerHTML = '<span class="block h-3 w-3 rounded-full bg-champagne"></span>'
        new mapboxgl.Marker({ element: marker }).setLngLat([longitude, latitude]).addTo(instance)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
      map?.remove()
    }
  }, [enabled, latitude, longitude])

  if (!enabled) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-champagne/70 bg-eucalyptus/60 p-6 text-center text-charcoal/60 ${className}`}
      >
        <MapPin className="h-8 w-8" aria-hidden="true" />
        <p className="text-sm font-medium">{address || 'Location coming soon'}</p>
      </div>
    )
  }

  return (
    <div
      ref={container}
      role="region"
      aria-label={`Map showing ${address || 'the property location'}`}
      className={`overflow-hidden rounded-2xl border border-champagne/70 ${className}`}
    />
  )
}
