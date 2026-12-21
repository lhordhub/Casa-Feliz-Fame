export interface AvatarSubject {
  full_name?: string | null
  username?: string | null
  email?: string | null
  avatar_path?: string | null
}

export function initialOf(subject: AvatarSubject) {
  const source = [subject.full_name, subject.username, subject.email].find((value) => value && value.trim())
  const first = source ? Array.from(source.trim())[0] : ''
  return first ? first.toLocaleUpperCase() : '?'
}

const TONES = ['bg-champagne text-charcoal', 'bg-eucalyptus text-charcoal', 'bg-sage/60 text-charcoal']

export function toneOf(initial: string) {
  return TONES[initial.charCodeAt(0) % TONES.length]
}

export const AVATAR_SIZE = 512
export const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif'

export async function prepareAvatar(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.')
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('That image could not be read. Try a JPG, PNG or WebP photo.')
  }
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_SIZE
  canvas.height = AVATAR_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser cannot process images.')
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  )
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86))
  if (!blob) throw new Error('That image could not be processed.')
  return blob
}
