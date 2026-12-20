import {
  Car,
  CookingPot,
  Droplets,
  Laptop,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trees,
  Tv,
  WashingMachine,
  Waves,
  Wifi,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Amenity } from '../../types/property'

const iconMap: Record<string, LucideIcon> = {
  wifi: Wifi,
  snowflake: Snowflake,
  'cooking-pot': CookingPot,
  car: Car,
  waves: Waves,
  'washing-machine': WashingMachine,
  tv: Tv,
  droplets: Droplets,
  trees: Trees,
  'shield-check': ShieldCheck,
  laptop: Laptop,
}

interface AmenityListProps {
  amenities: Amenity[]
  limit?: number
}

export default function AmenityList({ amenities, limit }: AmenityListProps) {
  const visible = limit ? amenities.slice(0, limit) : amenities

  if (amenities.length === 0) {
    return (
      <p className="rounded-2xl border border-champagne/70 bg-white/60 p-5 text-sm text-charcoal/70">
        Amenities will be listed here soon.
      </p>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map((amenity) => {
        const Icon = (amenity.icon && iconMap[amenity.icon]) || Sparkles
        return (
          <li
            key={amenity.id}
            className="flex items-center gap-3 rounded-2xl border border-champagne/70 bg-white/60 px-4 py-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-eucalyptus text-charcoal">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium">{amenity.name}</span>
          </li>
        )
      })}
    </ul>
  )
}
