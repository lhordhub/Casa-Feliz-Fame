import { Bath, Bed, CookingPot, Image, Sofa, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { imageUrl } from '../../services/propertyService'
import type { ImageCategory, PropertyImage } from '../../types/property'

export type PhotoRatio = 'hero' | 'landscape' | 'square' | 'portrait'

const ratioClasses: Record<PhotoRatio, string> = {
  hero: 'aspect-[4/3] md:aspect-[16/8]',
  landscape: 'aspect-[4/3]',
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
}

const icons: Record<ImageCategory, LucideIcon> = {
  hero: Image,
  gallery: Image,
  bedroom: Bed,
  bathroom: Bath,
  living_room: Sofa,
  kitchen: CookingPot,
  amenity: Sparkles,
}

interface PhotoSlotProps {
  image?: PropertyImage | null
  category?: ImageCategory
  label: string
  ratio?: PhotoRatio
  className?: string
  onClick?: () => void
}

export default function PhotoSlot({
  image,
  category = 'gallery',
  label,
  ratio = 'landscape',
  className = '',
  onClick,
}: PhotoSlotProps) {
  const Icon = icons[category]
  const base = `relative w-full overflow-hidden rounded-2xl ${ratioClasses[ratio]} ${className}`

  const content = image ? (
    <img
      src={imageUrl(image.storage_path)}
      alt={image.caption ?? label}
      loading="lazy"
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
    />
  ) : (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 border border-champagne/70 bg-eucalyptus/60 text-charcoal/45"
      role="img"
      aria-label={`${label} photo placeholder`}
    >
      <Icon className="h-8 w-8" aria-hidden="true" />
      <span className="text-xs font-medium">{label}</span>
    </div>
  )

  if (onClick && image) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`View photo: ${image.caption ?? label}`}
        className={`group ${base} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-ivory`}
      >
        {content}
      </button>
    )
  }

  return <div className={`group ${base}`}>{content}</div>
}
