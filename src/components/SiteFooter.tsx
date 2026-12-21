import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import BrandLogo from './BrandLogo'
import SocialIcon from './SocialIcon'
import { useSiteContact } from '../hooks/useSiteContact'
import { SOCIAL_PLATFORMS } from '../lib/socialLinks'

const YEAR = new Date().getFullYear()

export default function SiteFooter() {
  const contact = useSiteContact()
  const socials = SOCIAL_PLATFORMS.filter(({ key }) => contact?.links[key])
  const hasContact = Boolean(contact && (contact.phone || contact.email || contact.address))

  return (
    <footer className="mt-20 border-t border-champagne/60 bg-ivory">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="space-y-4">
          <BrandLogo />
          <p className="max-w-xs text-sm leading-relaxed text-charcoal/65">
            A calm, welcoming place to stay. Book directly with us.
          </p>
        </div>

        <nav aria-label="Footer" className="space-y-3">
          <h2 className="font-display text-lg font-semibold">Links</h2>
          <ul className="space-y-2 text-sm text-charcoal/75">
            <li>
              <Link to="/property" className="hover:text-charcoal">
                The property
              </Link>
            </li>
            <li>
              <Link to="/book" className="hover:text-charcoal">
                Book now
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-charcoal">
                Sign in
              </Link>
            </li>
          </ul>
          {socials.length > 0 && (
            <ul aria-label="Social media" className="flex flex-wrap gap-2 pt-2">
              {socials.map(({ key, label }) => (
                <li key={key}>
                  <a
                    href={contact?.links[key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-champagne text-charcoal/75 transition-colors hover:bg-champagne/30 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
                  >
                    <SocialIcon name={key} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </nav>

        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold">Contacts</h2>
          {hasContact ? (
            <ul className="space-y-2 text-sm text-charcoal/75">
              {contact?.phone && (
                <li className="flex items-start gap-2">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="hover:text-charcoal">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact?.email && (
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                  <a href={`mailto:${contact.email}`} className="break-all hover:text-charcoal">
                    {contact.email}
                  </a>
                </li>
              )}
              {contact?.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                  <span>{contact.address}</span>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-sm text-charcoal/55">Contact details will be posted here soon.</p>
          )}
        </div>
      </div>
      <div className="border-t border-champagne/60">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-charcoal/55 sm:px-6">
          &copy; {YEAR} Casa Feliz @ Fame. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
