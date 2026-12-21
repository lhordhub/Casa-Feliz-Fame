export type TravelMode = 'driving' | 'walking' | 'cycling'

export interface RouteStep {
  instruction: string
  distance: number
  duration: number
}

export interface RouteResult {
  coordinates: [number, number][]
  distance: number
  duration: number
  steps: RouteStep[]
}

export interface LngLat {
  longitude: number
  latitude: number
}

export class NoRouteError extends Error {
  constructor() {
    super('No route found between these places. Try another starting point or travel mode.')
  }
}

interface DirectionsResponse {
  code?: string
  routes?: {
    distance: number
    duration: number
    geometry: { coordinates: [number, number][] }
    legs: { steps: { distance: number; duration: number; maneuver: { instruction: string } }[] }[]
  }[]
}

export async function fetchRoute(from: LngLat, to: LngLat, mode: TravelMode, token: string): Promise<RouteResult> {
  const coordinates = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`
  const url = `https://api.mapbox.com/directions/v5/mapbox/${mode}/${coordinates}?geometries=geojson&overview=full&steps=true&language=en&access_token=${token}`
  const response = await fetch(url)
  if (!response.ok && response.status !== 422) {
    throw new Error('Directions are unavailable right now. Please try again in a moment.')
  }
  const body = (await response.json()) as DirectionsResponse
  const route = body.routes?.[0]
  if (!route) throw new NoRouteError()
  return {
    coordinates: route.geometry.coordinates,
    distance: route.distance,
    duration: route.duration,
    steps: route.legs.flatMap((leg) =>
      leg.steps.map((step) => ({
        instruction: step.maneuver.instruction,
        distance: step.distance,
        duration: step.duration,
      })),
    ),
  }
}

export function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`
}

export function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}
