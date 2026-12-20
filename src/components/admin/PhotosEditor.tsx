import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'
import { useAsync } from '../../hooks/useAsync'
import { deleteImage, fetchImages, swapImageOrder, updateImage, uploadImage } from '../../services/adminService'
import { imageUrl } from '../../services/propertyService'
import type { ImageCategory, PropertyImage } from '../../types/property'

const CATEGORIES: { value: ImageCategory; label: string }[] = [
  { value: 'hero', label: 'Main photo' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'bedroom', label: 'Bedroom' },
  { value: 'bathroom', label: 'Bathroom' },
  { value: 'living_room', label: 'Living room' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'amenity', label: 'Amenity' },
]

function PhotoRow({
  image,
  index,
  total,
  onMove,
  onChange,
  onDelete,
}: {
  image: PropertyImage
  index: number
  total: number
  onMove: (direction: -1 | 1) => void
  onChange: (values: { category?: ImageCategory; caption?: string | null }) => void
  onDelete: () => void
}) {
  const [caption, setCaption] = useState(image.caption ?? '')

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-champagne bg-white/60 p-4 sm:flex-row">
      <img src={imageUrl(image.storage_path)} alt={image.caption ?? 'Property photo'} className="h-40 w-full rounded-xl object-cover sm:w-56" />
      <div className="flex-1 space-y-3">
        <div>
          <label htmlFor={`cat-${image.id}`} className="mb-1 block text-xs font-medium">Category</label>
          <select
            id={`cat-${image.id}`}
            value={image.category}
            onChange={(event) => onChange({ category: event.target.value as ImageCategory })}
            className="w-full rounded-xl border border-champagne bg-white/70 px-3 py-2 text-sm"
          >
            {CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>{category.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`cap-${image.id}`} className="mb-1 block text-xs font-medium">Caption</label>
          <input
            id={`cap-${image.id}`}
            value={caption}
            maxLength={160}
            onChange={(event) => setCaption(event.target.value)}
            onBlur={() => {
              if (caption.trim() !== (image.caption ?? '')) onChange({ caption: caption.trim() || null })
            }}
            className="w-full rounded-xl border border-champagne bg-white/70 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" className="px-3 py-2" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up">
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button variant="secondary" className="px-3 py-2" disabled={index === total - 1} onClick={() => onMove(1)} aria-label="Move down">
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button variant="secondary" className="px-3 py-2" onClick={onDelete} aria-label="Delete photo">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  )
}

export default function PhotosEditor({ propertyId }: { propertyId: string }) {
  const [version, setVersion] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState<ImageCategory>('gallery')
  const [files, setFiles] = useState<File[]>([])
  const [fileKey, setFileKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => fetchImages(propertyId).then((images) => ({ images, version })), [propertyId, version])
  const state = useAsync(load)
  const refresh = () => setVersion((value) => value + 1)

  async function act(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
      refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.')
    }
  }

  async function handleUpload(event: FormEvent) {
    event.preventDefault()
    if (state.status !== 'ready' || files.length === 0) return
    setBusy(true)
    setError(null)
    try {
      const last = state.data.images.reduce((max, image) => Math.max(max, image.sort_order), 0)
      for (const [index, file] of files.entries()) {
        await uploadImage(propertyId, file, category, last + index + 1)
      }
      setFiles([])
      setFileKey((value) => value + 1)
      refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Upload failed.')
      refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {error && <FormAlert>{error}</FormAlert>}

      <form onSubmit={handleUpload} noValidate className="space-y-4 rounded-2xl border border-champagne bg-white/60 p-5">
        <h2 className="font-display text-2xl font-semibold">Add photos</h2>
        <div>
          <label htmlFor="photo-category" className="mb-1.5 block text-sm font-medium">Category</label>
          <select
            id="photo-category"
            value={category}
            onChange={(event) => setCategory(event.target.value as ImageCategory)}
            className="w-full max-w-xs rounded-xl border border-champagne bg-white/70 px-4 py-3 text-sm"
          >
            {CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="photo-files" className="mb-1.5 block text-sm font-medium">Photos</label>
          <input
            key={fileKey}
            id="photo-files"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
            className="block w-full text-sm file:mr-4 file:rounded-xl file:border-0 file:bg-champagne file:px-4 file:py-2.5 file:text-sm file:font-medium"
          />
          <p className="mt-1.5 text-xs text-charcoal/60">JPG, PNG or WebP, up to 8 MB each.</p>
        </div>
        <Button type="submit" loading={busy} disabled={files.length === 0}>
          Upload {files.length > 0 ? files.length : ''} photo{files.length === 1 ? '' : 's'}
        </Button>
      </form>

      {state.status === 'loading' && <p className="text-sm text-charcoal/60">Loading photos...</p>}
      {state.status === 'error' && <FormAlert>{state.message}</FormAlert>}
      {state.status === 'ready' && state.data.images.length === 0 && (
        <p className="rounded-2xl border border-dashed border-champagne p-10 text-center text-sm text-charcoal/70">
          No photos yet. The public site shows placeholders until you upload some.
        </p>
      )}
      {state.status === 'ready' && state.data.images.length > 0 && (
        <ul className="space-y-4">
          {state.data.images.map((image, index, all) => (
            <PhotoRow
              key={image.id}
              image={image}
              index={index}
              total={all.length}
              onMove={(direction) => void act(() => swapImageOrder(image, all[index + direction]))}
              onChange={(values) => void act(() => updateImage(image.id, values))}
              onDelete={() => {
                if (window.confirm('Delete this photo?')) void act(() => deleteImage(image))
              }}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
