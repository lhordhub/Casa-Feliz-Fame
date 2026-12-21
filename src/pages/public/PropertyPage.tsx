import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Clock, MapPin, Phone, Mail } from 'lucide-react'
import PublicLayout from '../../components/PublicLayout'
import AmenityList from '../../components/property/AmenityList'
import AvailabilityCalendar from '../../components/property/AvailabilityCalendar'
import PhotoGrid from '../../components/property/PhotoGrid'
import PhotoSlot from '../../components/property/PhotoSlot'
import RoomCarousel from '../../components/property/RoomCarousel'
import PricingCard from '../../components/property/PricingCard'
import { PropertyError, PropertyLoading } from '../../components/property/PropertyPageState'
import PropertyFacts from '../../components/property/PropertyFacts'
import PropertyLocation from '../../components/property/PropertyLocation'
import ReviewsSection from '../../components/property/ReviewsSection'
import SectionHeading from '../../components/property/SectionHeading'
import { usePropertyData } from '../../hooks/usePropertyData'
import { formatClock, formatPeso } from '../../lib/format'
import { galleryImages, imagesOf } from '../../lib/images'
import type { ImageCategory } from '../../types/property'

const rooms: { category: ImageCategory; label: string }[] = [
  { category: 'bedroom', label: 'Bedroom' },
  { category: 'bathroom', label: 'Bathroom' },
  { category: 'living_room', label: 'Living room' },
  { category: 'kitchen', label: 'Kitchen' },
]

function TextBlock({ title, text, empty }: { title: string; text: string; empty: string }) {
  return (
    <div className="rounded-2xl border border-champagne/70 bg-white/60 p-5">
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-charcoal/75">
        {text.trim() || empty}
      </p>
    </div>
  )
}

export default function PropertyPage() {
  const state = usePropertyData()
  const { hash } = useLocation()
  const ready = state.status === 'ready'

  useEffect(() => {
    if (!ready || !hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [ready, hash])

  if (state.status === 'loading') {
    return (
      <PublicLayout>
        <PropertyLoading />
      </PublicLayout>
    )
  }

  if (state.status === 'error') {
    return (
      <PublicLayout>
        <PropertyError message={state.message} />
      </PublicLayout>
    )
  }

  const { property, images, amenities, reviews, unavailable, today } = state.data

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 lg:pb-0">
        <h1 className="font-display text-4xl font-semibold sm:text-5xl">{property.name}</h1>
        {property.address && (
          <p className="mt-2 flex items-center gap-2 text-sm text-charcoal/70">
            <MapPin className="h-4 w-4 text-sage" aria-hidden="true" />
            {property.address}
          </p>
        )}

        <div className="mt-6">
          <PhotoGrid images={galleryImages(images)} />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-14">
            <section>
              <PropertyFacts property={property} />
              <div className="mt-8">
                <SectionHeading title="About this place" />
                <p className="whitespace-pre-line text-base leading-relaxed text-charcoal/80">
                  {property.description}
                </p>
              </div>
            </section>

            <section>
              <SectionHeading title="Rooms" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {rooms.map(({ category, label }) => (
                  <figure key={category}>
                    <RoomCarousel images={imagesOf(images, category)} category={category} label={label} />
                    <figcaption className="mt-2 text-sm font-medium">{label}</figcaption>
                  </figure>
                ))}
              </div>
            </section>

            <section id="amenities" className="scroll-mt-24">
              <SectionHeading title="Amenities" />
              <AmenityList amenities={amenities} />
              {imagesOf(images, 'amenity').length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {imagesOf(images, 'amenity').map((image) => (
                    <PhotoSlot key={image.id} image={image} category="amenity" label="Amenity" />
                  ))}
                </div>
              )}
            </section>

            <section id="availability" className="scroll-mt-24">
              <SectionHeading
                title="Availability"
                description="Dates in beige are already reserved or blocked."
              />
              <AvailabilityCalendar unavailable={unavailable} today={today} />
            </section>

            <section>
              <SectionHeading title="House rules and stay details" />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-champagne/70 bg-white/60 p-5 md:col-span-2">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden="true" />
                  <p className="text-sm">
                    Check-in from <strong>{formatClock(property.checkin_time)}</strong> · Check-out by{' '}
                    <strong>{formatClock(property.checkout_time)}</strong>
                  </p>
                </div>
                <TextBlock title="House rules" text={property.house_rules} empty="House rules will be shared soon." />
                <TextBlock
                  title="Check-in instructions"
                  text={property.checkin_instructions}
                  empty="Check-in instructions will be sent with your booking."
                />
                <TextBlock
                  title="Check-out instructions"
                  text={property.checkout_instructions}
                  empty="Check-out instructions will be shared soon."
                />
                <div className="rounded-2xl border border-champagne/70 bg-white/60 p-5">
                  <h3 className="font-display text-xl font-semibold">Fees</h3>
                  <dl className="mt-2 space-y-1 text-sm text-charcoal/75">
                    <div className="flex justify-between">
                      <dt>Per night</dt>
                      <dd>{formatPeso(property.price_per_night)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Cleaning fee</dt>
                      <dd>{formatPeso(property.cleaning_fee)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Service fee</dt>
                      <dd>{formatPeso(property.service_fee)}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>

            <section id="location" className="scroll-mt-20">
              <SectionHeading title="Location" />
              <PropertyLocation
                latitude={property.latitude}
                longitude={property.longitude}
                address={property.address}
              />
              {(property.contact_email || property.contact_phone) && (
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-charcoal/75">
                  {property.contact_phone && (
                    <li className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-sage" aria-hidden="true" />
                      {property.contact_phone}
                    </li>
                  )}
                  {property.contact_email && (
                    <li className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-sage" aria-hidden="true" />
                      {property.contact_email}
                    </li>
                  )}
                </ul>
              )}
            </section>

            <section>
              <SectionHeading title="Guest reviews" />
              <ReviewsSection reviews={reviews} />
            </section>
          </div>

          <aside id="reserve" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
            <PricingCard property={property} unavailable={unavailable} today={today} />
          </aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-champagne bg-ivory/95 px-4 py-3 backdrop-blur lg:hidden">
        <p>
          <span className="font-display text-2xl font-semibold">{formatPeso(property.price_per_night)}</span>
          <span className="text-sm text-charcoal/60"> / night</span>
        </p>
        <a
          href="#reserve"
          className="rounded-xl bg-charcoal px-5 py-3 text-sm font-medium text-ivory transition-colors hover:bg-charcoal/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        >
          Reserve
        </a>
      </div>
    </PublicLayout>
  )
}
