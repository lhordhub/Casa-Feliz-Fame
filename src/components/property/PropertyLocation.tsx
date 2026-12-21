import { useState } from 'react'
import type { LngLat, RouteResult } from '../../lib/directions'
import PropertyMap from './PropertyMap'
import RoutePlanner from './RoutePlanner'

interface PropertyLocationProps {
  latitude: number | null
  longitude: number | null
  address: string
}

export default function PropertyLocation({ latitude, longitude, address }: PropertyLocationProps) {
  const [origin, setOrigin] = useState<LngLat | null>(null)
  const [route, setRoute] = useState<RouteResult | null>(null)

  return (
    <div>
      <PropertyMap
        latitude={latitude}
        longitude={longitude}
        address={address}
        className="h-96"
        origin={origin}
        route={route}
      />
      {latitude !== null && longitude !== null && (
        <RoutePlanner
          destination={{ latitude, longitude }}
          onChange={(nextOrigin, nextRoute) => {
            setOrigin(nextOrigin)
            setRoute(nextRoute)
          }}
        />
      )}
    </div>
  )
}
