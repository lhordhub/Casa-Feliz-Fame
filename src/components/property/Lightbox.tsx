import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { imageUrl } from '../../services/propertyService'
import type { PropertyImage } from '../../types/property'

interface LightboxProps {
  images: PropertyImage[]
  index: number
  onClose: () => void
  onChange: (index: number) => void
}

export default function Lightbox({ images, index, onClose, onChange }: LightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const image = images[index]
  const count = images.length

  useEffect(() => {
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') onChange((index - 1 + count) % count)
      if (event.key === 'ArrowRight') onChange((index + 1) % count)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [index, count, onClose, onChange])

  if (!image) return null

  const buttonClass =
    'flex h-11 w-11 items-center justify-center rounded-full bg-ivory/90 text-charcoal transition-colors hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/90 p-4"
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close photo viewer"
        className={`${buttonClass} absolute right-4 top-4`}
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onChange((index - 1 + count) % count)
            }}
            aria-label="Previous photo"
            className={`${buttonClass} absolute left-4 top-1/2 -translate-y-1/2`}
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onChange((index + 1) % count)
            }}
            aria-label="Next photo"
            className={`${buttonClass} absolute right-4 top-1/2 -translate-y-1/2`}
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </>
      )}

      <figure className="max-h-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
        <img
          src={imageUrl(image.storage_path)}
          alt={image.caption ?? 'Property photo'}
          className="max-h-[80vh] rounded-2xl object-contain"
        />
        <figcaption className="mt-3 text-center text-sm text-ivory">
          {image.caption ? `${image.caption} · ` : ''}
          {index + 1} / {count}
        </figcaption>
      </figure>
    </div>
  )
}
