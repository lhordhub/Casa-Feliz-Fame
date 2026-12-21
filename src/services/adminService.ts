import { supabase } from '../lib/supabase'
import type { Amenity, ImageCategory, Property, PropertyImage } from '../types/property'

const MAX_IMAGE_BYTES = 8 * 1024 * 1024
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const KNOWN = ['22023', '42501', '23P01', '23514']

function fail(error: { code?: string; message: string }, fallback: string) {
  return new Error(error.code && KNOWN.includes(error.code) ? error.message : fallback)
}

export interface PropertyValues {
  name: string
  description: string
  address: string
  timezone: string
  price_per_night: number
  cleaning_fee: number
  service_fee: number
  bedrooms: number
  beds: number
  bathrooms: number
  max_guests: number
  house_rules: string
  checkin_instructions: string
  checkout_instructions: string
  checkin_time: string
  checkout_time: string
}

export async function fetchProperty(): Promise<Property> {
  const { data, error } = await supabase.from('properties').select('*').limit(1).maybeSingle()
  if (error || !data) throw new Error('Could not load the property. Please try again.')
  return data as Property
}

export async function updateProperty(id: string, values: PropertyValues) {
  const { error } = await supabase.from('properties').update(values).eq('id', id)
  if (error) throw new Error('Could not save the property. Check the values and try again.')
}

export interface ContactValues {
  contact_email: string | null
  contact_phone: string | null
  social_links: Record<string, string>
}

export async function updateContactLinks(id: string, values: ContactValues) {
  const { error } = await supabase.from('properties').update(values).eq('id', id)
  if (error) throw new Error('Could not save the contact details. Make sure the latest database update was run, then try again.')
}

export async function fetchAmenityCatalog(propertyId: string) {
  const [all, linked] = await Promise.all([
    supabase.from('amenities').select('id, name, icon').order('name'),
    supabase.from('property_amenities').select('amenity_id').eq('property_id', propertyId),
  ])
  if (all.error || linked.error) throw new Error('Could not load amenities. Please try again.')
  return {
    amenities: (all.data ?? []) as Amenity[],
    selected: new Set((linked.data ?? []).map((row) => row.amenity_id as string)),
  }
}

export async function setPropertyAmenity(propertyId: string, amenityId: string, enabled: boolean) {
  const result = enabled
    ? await supabase.from('property_amenities').insert({ property_id: propertyId, amenity_id: amenityId })
    : await supabase.from('property_amenities').delete().eq('property_id', propertyId).eq('amenity_id', amenityId)
  if (result.error) throw new Error('Could not update the amenity. Please try again.')
}

export async function addAmenity(propertyId: string, name: string) {
  const clean = name.trim()
  if (!clean) throw new Error('Enter an amenity name.')
  const created = await supabase.from('amenities').insert({ name: clean }).select('id').single()
  if (created.error || !created.data) throw new Error('That amenity already exists or could not be saved.')
  await setPropertyAmenity(propertyId, created.data.id as string, true)
}

export async function fetchImages(propertyId: string): Promise<PropertyImage[]> {
  const { data, error } = await supabase
    .from('property_images')
    .select('id, storage_path, category, caption, sort_order')
    .eq('property_id', propertyId)
    .order('sort_order')
    .order('created_at')
  if (error) throw new Error('Could not load photos. Please try again.')
  return (data ?? []) as PropertyImage[]
}

export async function uploadImage(propertyId: string, file: File, category: ImageCategory, sortOrder: number) {
  const ext = IMAGE_TYPES[file.type]
  if (!ext) throw new Error('Photos must be JPG, PNG or WebP.')
  if (file.size > MAX_IMAGE_BYTES) throw new Error('Each photo must be 8 MB or smaller.')

  const path = `property/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`
  const upload = await supabase.storage
    .from('property-images')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (upload.error) throw new Error('Could not upload the photo. Please try again.')

  const { error } = await supabase
    .from('property_images')
    .insert({ property_id: propertyId, storage_path: path, category, sort_order: sortOrder })
  if (error) {
    await supabase.storage.from('property-images').remove([path])
    throw new Error('Could not save the photo. Please try again.')
  }
}

export async function updateImage(id: string, values: { category?: ImageCategory; caption?: string | null }) {
  const { error } = await supabase.from('property_images').update(values).eq('id', id)
  if (error) throw new Error('Could not update the photo. Please try again.')
}

export async function swapImageOrder(a: PropertyImage, b: PropertyImage) {
  const first = await supabase.from('property_images').update({ sort_order: b.sort_order }).eq('id', a.id)
  const second = await supabase.from('property_images').update({ sort_order: a.sort_order }).eq('id', b.id)
  if (first.error || second.error) throw new Error('Could not reorder the photos. Please try again.')
}

export async function deleteImage(image: PropertyImage) {
  const { error } = await supabase.from('property_images').delete().eq('id', image.id)
  if (error) throw new Error('Could not delete the photo. Please try again.')
  await supabase.storage.from('property-images').remove([image.storage_path])
}

export interface AvailabilityBlock {
  id: string
  start_date: string
  end_date: string
  reason: string | null
}

export async function fetchBlocks(): Promise<AvailabilityBlock[]> {
  const { data, error } = await supabase
    .from('property_availability')
    .select('id, start_date, end_date, reason')
    .order('start_date')
  if (error) throw new Error('Could not load blocked dates. Please try again.')
  return (data ?? []) as AvailabilityBlock[]
}

export async function addBlock(
  propertyId: string,
  userId: string,
  start: string,
  end: string,
  reason: string,
) {
  const { error } = await supabase.from('property_availability').insert({
    property_id: propertyId,
    start_date: start,
    end_date: end,
    reason: reason.trim() || null,
    created_by: userId,
  })
  if (error) throw fail(error, 'Could not block those dates. Please try again.')
}

export async function deleteBlock(id: string) {
  const { error } = await supabase.from('property_availability').delete().eq('id', id)
  if (error) throw new Error('Could not remove the block. Please try again.')
}

export interface Cohost {
  id: string
  email: string
  full_name: string | null
  phone: string | null
  is_active: boolean
}

export async function fetchCohosts(): Promise<Cohost[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, is_active')
    .eq('role', 'co_host')
    .order('email')
  if (error) throw new Error('Could not load co-hosts. Please try again.')
  return (data ?? []) as Cohost[]
}

export async function addCohost(email: string) {
  const { error } = await supabase.rpc('add_cohost', { p_email: email })
  if (error) throw fail(error, 'Could not add the co-host. Please try again.')
}

export async function removeCohost(id: string) {
  const { error } = await supabase.rpc('remove_cohost', { p_profile_id: id })
  if (error) throw fail(error, 'Could not remove the co-host. Please try again.')
}

export async function setCohostActive(id: string, active: boolean) {
  const { error } = await supabase.from('profiles').update({ is_active: active }).eq('id', id)
  if (error) throw new Error('Could not update the account. Please try again.')
}

export async function updateLocation(id: string, latitude: number | null, longitude: number | null) {
  const { error } = await supabase.from('properties').update({ latitude, longitude }).eq('id', id)
  if (error) throw new Error('Could not save the location. Please try again.')
}

export interface GeocodeResult {
  label: string
  latitude: number
  longitude: number
}

export async function searchPlaces(query: string, token: string): Promise<GeocodeResult[]> {
  const url = `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(query)}&limit=5&country=ph&access_token=${token}`
  const response = await fetch(url)
  if (!response.ok) throw new Error('Search is unavailable right now. Place the pin on the map or enter coordinates.')
  const body = (await response.json()) as {
    features?: { geometry: { coordinates: [number, number] }; properties: { full_address?: string; name?: string } }[]
  }
  return (body.features ?? []).map((feature) => ({
    label: feature.properties.full_address ?? feature.properties.name ?? 'Unnamed place',
    longitude: feature.geometry.coordinates[0],
    latitude: feature.geometry.coordinates[1],
  }))
}
