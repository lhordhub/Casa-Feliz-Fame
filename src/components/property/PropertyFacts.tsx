import { Bath, Bed, DoorOpen, Users } from 'lucide-react'
import { plural } from '../../lib/format'
import type { Property } from '../../types/property'

export default function PropertyFacts({
  property,
  compact = false,
}: {
  property: Property
  compact?: boolean
}) {
  const facts = [
    { icon: Users, label: plural(property.max_guests, 'guest') },
    { icon: DoorOpen, label: plural(property.bedrooms, 'bedroom') },
    { icon: Bed, label: plural(property.beds, 'bed') },
    { icon: Bath, label: plural(property.bathrooms, 'bathroom') },
  ]

  return (
    <ul className={`grid grid-cols-2 gap-3 ${compact ? '' : 'sm:grid-cols-4'}`}>
      {facts.map(({ icon: Icon, label }) => (
        <li
          key={label}
          className="flex items-center gap-3 rounded-2xl border border-champagne/70 bg-white/60 px-4 py-3"
        >
          <Icon className="h-5 w-5 shrink-0 text-sage" aria-hidden="true" />
          <span className="text-sm font-medium">{label}</span>
        </li>
      ))}
    </ul>
  )
}
