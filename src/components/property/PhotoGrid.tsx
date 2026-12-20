import { useState } from 'react'
import { LayoutGrid } from 'lucide-react'
import type { PropertyImage } from '../../types/property'
import Lightbox from './Lightbox'
import PhotoSlot from './PhotoSlot'

interface PhotoGridProps {
  images: PropertyImage[]
}

const SLOT_COUNT = 5

export default function PhotoGrid({ images }: PhotoGridProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const slots = Array.from({ length: SLOT_COUNT }, (_, index) => images[index] ?? null)

  return (
    <div className="relative">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
        <PhotoSlot
          image={slots[0]}
          label="Main photo"
          ratio="landscape"
          className="col-span-2 md:row-span-2 md:aspect-auto md:h-full"
          onClick={() => setOpenIndex(0)}
        />
        {slots.slice(1).map((image, index) => (
          <PhotoSlot
            key={image?.id ?? `placeholder-${index}`}
            image={image}
            label={`Photo ${index + 2}`}
            ratio="landscape"
            onClick={() => setOpenIndex(index + 1)}
          />
        ))}
      </div>

      {images.length > 0 && (
        <button
          type="button"
          onClick={() => setOpenIndex(0)}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl bg-ivory/95 px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        >
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          Show all {images.length} photos
        </button>
      )}

      {openIndex !== null && (
        <Lightbox
          images={images}
          index={openIndex}
          onClose={() => setOpenIndex(null)}
          onChange={setOpenIndex}
        />
      )}
    </div>
  )
}
