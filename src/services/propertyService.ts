import { addDays, todayIn } from '../lib/dates'
import { supabase } from '../lib/supabase'
import type {
  Amenity,
  DateRange,
  Property,
  PropertyBundle,
  PropertyImage,
  Review,
} from '../types/property'

const IMAGE_BUCKET = 'property-images'

export function imageUrl(path: string) {
  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
}

export async function fetchPropertyBundle(): Promise<PropertyBundle> {
  const { data, error } = await supabase.from('properties').select('*').limit(1).maybeSingle()

  if (error || !data) {
    throw new Error('Property information is not available right now. Please try again later.')
  }

  const property = data as Property
  const today = todayIn(property.timezone)

  const [images, amenities, reviews, unavailable] = await Promise.all([
    supabase
      .from('property_images')
      .select('id, storage_path, category, caption, sort_order')
      .eq('property_id', property.id)
      .order('sort_order', { ascending: true }),
    supabase
      .from('property_amenities')
      .select('amenities(id, name, icon)')
      .eq('property_id', property.id),
    supabase
      .from('public_reviews')
      .select('id, rating, comment, created_at, reviewer_name')
      .eq('property_id', property.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.rpc('get_unavailable_dates', { p_from: today, p_to: addDays(today, 365) }),
  ])

  const amenityRows = (amenities.data ?? []) as unknown as { amenities: Amenity | null }[]

  return {
    property,
    today,
    images: (images.data ?? []) as PropertyImage[],
    amenities: amenityRows
      .map((row) => row.amenities)
      .filter((amenity): amenity is Amenity => amenity !== null)
      .sort((a, b) => a.name.localeCompare(b.name)),
    reviews: (reviews.data ?? []) as Review[],
    unavailable: (unavailable.data ?? []) as DateRange[],
  }
}
