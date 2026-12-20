import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

const YEAR = new Date().getFullYear()

export default function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-champagne/60 bg-ivory">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center">
        <BrandLogo />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-charcoal/70">
          <Link to="/property" className="hover:text-charcoal">
            The property
          </Link>
          <Link to="/book" className="hover:text-charcoal">
            Book now
          </Link>
          <Link to="/login" className="hover:text-charcoal">
            Sign in
          </Link>
        </nav>
        <p className="text-xs text-charcoal/55">
          &copy; {YEAR} Casa Feliz @ Fame. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
