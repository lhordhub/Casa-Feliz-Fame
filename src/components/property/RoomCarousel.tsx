import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { imageUrl } from '../../services/propertyService'
import type { ImageCategory, PropertyImage } from '../../types/property'
import PhotoSlot from './PhotoSlot'

interface RoomCarouselProps {
  images: PropertyImage[]
  category: ImageCategory
  label: string
}

export default function RoomCarousel({ images, category, label }: RoomCarouselProps) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const total = images.length

  if (total === 0) return <PhotoSlot image={null} category={category} label={label} />

  const goTo = (target: number) => {
    const element = track.current
    if (!element) return
    const next = Math.max(0, Math.min(total - 1, target))
    element.scrollTo({ left: next * element.clientWidth, behavior: 'smooth' })
  }

  const handleScroll = () => {
    const element = track.current
    if (!element || element.clientWidth === 0) return
    setIndex(Math.max(0, Math.min(total - 1, Math.round(element.scrollLeft / element.clientWidth))))
  }

  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goTo(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goTo(index - 1)
    }
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`${label} photos`}
      tabIndex={0}
      onKeyDown={handleKey}
      className="group relative overflow-hidden rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
    >
      <div
        ref={track}
        onScroll={handleScroll}
        className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, position) => (
          <div
            key={image.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${position + 1} of ${total}`}
            className="h-full w-full shrink-0 snap-center"
          >
            <img
              src={imageUrl(image.storage_path)}
              alt={image.caption ?? `${label} photo ${position + 1}`}
              loading={position === 0 ? 'eager' : 'lazy'}
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <span
            aria-live="polite"
            className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-charcoal/75 px-2.5 py-1 text-xs font-medium text-ivory"
          >
            {index + 1}/{total}
          </span>
          {index > 0 && (
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label={`Previous ${label} photo`}
              className="absolute left-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage sm:flex"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {index < total - 1 && (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label={`Next ${label} photo`}
              className="absolute right-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage sm:flex"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </>
      )}
    </div>
  )
}
