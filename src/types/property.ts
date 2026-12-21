export type ImageCategory =
  | 'hero'
  | 'gallery'
  | 'bedroom'
  | 'bathroom'
  | 'living_room'
  | 'kitchen'
  | 'amenity'

export interface Property {
  id: string
  name: string
  description: string
  address: string
  latitude: number | null
  longitude: number | null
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
  contact_email: string | null
  contact_phone: string | null
  social_links?: Record<string, string> | null
}

export interface PropertyImage {
  id: string
  storage_path: string
  category: ImageCategory
  caption: string | null
  sort_order: number
}

export interface Amenity {
  id: string
  name: string
  icon: string | null
}

export interface Review {
  id: string
  rating: number
  comment: string | null
  created_at: string
  reviewer_name: string
}

export interface DateRange {
  start_date: string
  end_date: string
}

export interface PropertyBundle {
  property: Property
  images: PropertyImage[]
  amenities: Amenity[]
  reviews: Review[]
  unavailable: DateRange[]
  today: string
}
