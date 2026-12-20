import type { ImageCategory, PropertyImage } from '../types/property'

export function imagesOf(images: PropertyImage[], category: ImageCategory) {
  return images.filter((image) => image.category === category)
}

export function galleryImages(images: PropertyImage[]) {
  const hero = imagesOf(images, 'hero')
  const gallery = imagesOf(images, 'gallery')
  return [...hero, ...gallery]
}

export function heroImage(images: PropertyImage[]) {
  return imagesOf(images, 'hero')[0] ?? imagesOf(images, 'gallery')[0] ?? null
}
