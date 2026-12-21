import { Link } from 'react-router-dom'
import { Home, Mail, MapPin, Phone } from 'lucide-react'
import { useSiteContact } from '../hooks/useSiteContact'
import { SOCIAL_PLATFORMS } from '../lib/socialLinks'

const YEAR = new Date().getFullYear()

const linkClass = 'transition-colors hover:text-champagne focus-visible:outline-none focus-visible:underline'

export default function SiteFooter() {
  const contact = useSiteContact()
  const socials = SOCIAL_PLATFORMS.filter(({ key }) => contact?.links[key])
  const hasContact = Boolean(contact && (contact.phone || contact.email || contact.address))

  return (
    <footer className="mt-16 bg-charcoal text-ivory">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:underline">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-champagne text-charcoal">
              <Home className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-3xl font-semibold leading-none">
              Casa Feliz <span className="text-champagne">@ Fame</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-ivory/80">
            A calm, welcoming place to stay. Book directly with us.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-champagne">Contact</h2>
          {hasContact ? (
            <ul className="mt-4 space-y-3 text-base text-ivory/90">
              {contact?.phone && (
                <li className="flex items-start gap-3">
                  <Phone className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className={linkClass}>
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact?.email && (
                <li className="flex items-start gap-3">
                  <Mail className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
                  <a href={`mailto:${contact.email}`} className={`break-all ${linkClass}`}>
                    {contact.email}
                  </a>
                </li>
              )}
              {contact?.address && (
                <li className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{contact.address}</span>
                </li>
              )}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ivory/60">Contact details will be posted here soon.</p>
          )}
        </div>

        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-champagne">Links</h2>
          <ul className="mt-4 space-y-3 text-base text-ivory/90">
            {socials.map(({ key, label }) => (
              <li key={key}>
                <a href={contact?.links[key]} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {label}
                </a>
              </li>
            ))}
            <li>
              <Link to="/property" className={linkClass}>
                The property
              </Link>
            </li>
            <li>
              <Link to="/book" className={linkClass}>
                Book now
              </Link>
            </li>
            <li>
              <Link to="/property#location" className={linkClass}>
                Directions
              </Link>
            </li>
            <li>
              <Link to="/login" className={linkClass}>
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-ivory/15">
        <p className="mx-auto max-w-6xl px-4 py-5 text-center text-sm text-ivory/65 sm:px-6">
          &copy; {YEAR} Casa Feliz @ Fame. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
