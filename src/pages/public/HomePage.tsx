import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import PublicLayout from '../../components/PublicLayout'
import AmenityList from '../../components/property/AmenityList'
import PhotoSlot from '../../components/property/PhotoSlot'
import { PropertyError, PropertyLoading } from '../../components/property/PropertyPageState'
import PropertyFacts from '../../components/property/PropertyFacts'
import PropertyMap from '../../components/property/PropertyMap'
import ReviewsSection from '../../components/property/ReviewsSection'
import SectionHeading from '../../components/property/SectionHeading'
import { usePropertyData } from '../../hooks/usePropertyData'
import { formatPeso, truncate } from '../../lib/format'
import { heroImage, imagesOf } from '../../lib/images'

const buttonBase =
  'inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2'

export default function HomePage() {
  const state = usePropertyData()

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

  const { property, images, amenities, reviews } = state.data
  const gallery = imagesOf(images, 'gallery')
  const featured = Array.from({ length: 5 }, (_, index) => gallery[index] ?? null)

  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="relative">
          <PhotoSlot
            image={heroImage(images)}
            category="hero"
            label="Hero photo"
            ratio="hero"
            className="min-h-[22rem] rounded-3xl md:min-h-[30rem]"
          />
          <div className="absolute inset-x-4 bottom-4 max-w-xl rounded-3xl bg-ivory/95 p-6 shadow-lg backdrop-blur sm:inset-x-auto sm:bottom-8 sm:left-8 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">Welcome to</p>
            <h1 className="mt-1 font-display text-4xl font-semibold leading-tight sm:text-5xl">
              {property.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/75">
              {truncate(property.description, 160)}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/property" className={`${buttonBase} bg-charcoal text-ivory hover:bg-charcoal/90 focus-visible:ring-offset-ivory`}>
                Book now
              </Link>
              <Link
                to="/property"
                className={`${buttonBase} border border-champagne hover:bg-champagne/30 focus-visible:ring-offset-ivory`}
              >
                View the property
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div>
            <SectionHeading eyebrow="The stay" title="Your home away from home" />
            <p className="whitespace-pre-line text-base leading-relaxed text-charcoal/80">
              {property.description}
            </p>
          </div>
          <div>
            <PropertyFacts property={property} compact />
            <p className="mt-4 text-sm text-charcoal/70">
              From <span className="font-semibold text-charcoal">{formatPeso(property.price_per_night)}</span> per night
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <SectionHeading eyebrow="Gallery" title="A closer look" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <PhotoSlot
            image={featured[0]}
            label="Featured photo"
            className="col-span-2 md:row-span-2 md:aspect-auto md:h-full"
          />
          {featured.slice(1).map((image, index) => (
            <PhotoSlot key={image?.id ?? `placeholder-${index}`} image={image} label={`Photo ${index + 2}`} />
          ))}
        </div>
        <div className="mt-5">
          <Link to="/property" className="text-sm font-medium underline underline-offset-4">
            See all photos and details
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <SectionHeading eyebrow="Amenities" title="What this place offers" />
        <AmenityList amenities={amenities} limit={6} />
        {amenities.length > 6 && (
          <div className="mt-5">
            <Link to="/property#amenities" className="text-sm font-medium underline underline-offset-4">
              Show all {amenities.length} amenities
            </Link>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <SectionHeading eyebrow="Location" title="Where you will stay" />
        <div className="grid gap-5 lg:grid-cols-[1fr_2fr] lg:items-start">
          <div className="flex items-start gap-3 rounded-2xl border border-champagne/70 bg-white/60 p-5">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden="true" />
            <p className="text-sm leading-relaxed">{property.address || 'The address will be shared soon.'}</p>
          </div>
          <PropertyMap
            latitude={property.latitude}
            longitude={property.longitude}
            address={property.address}
            className="h-72"
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <SectionHeading eyebrow="Reviews" title="What guests say" />
        <ReviewsSection reviews={reviews} limit={3} />
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="rounded-3xl bg-eucalyptus px-6 py-12 text-center sm:px-12">
          <h2 className="font-display text-3xl font-semibold sm:text-4xl">Ready to book your stay?</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-charcoal/75">
            Pick your dates, choose how you would like to pay, and reserve in a few minutes.
          </p>
          <Link
            to="/property"
            className={`${buttonBase} mt-6 bg-charcoal text-ivory hover:bg-charcoal/90 focus-visible:ring-offset-eucalyptus`}
          >
            Check availability
          </Link>
        </div>
      </section>
    </PublicLayout>
  )
}
