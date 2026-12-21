import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { homePathFor } from '../lib/roles'
import BrandLogo from './BrandLogo'

const pill =
  'rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage'
const primary = `${pill} bg-charcoal text-ivory hover:bg-charcoal/90`
const quiet = `${pill} hover:bg-eucalyptus/50`

function navClass({ isActive }: { isActive: boolean }) {
  return `${pill} hover:bg-eucalyptus/50 ${isActive ? 'bg-eucalyptus/60' : ''}`
}

export default function PublicHeader() {
  const { profile, loading } = useAuth()
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)

  const links = (
    <>
      <NavLink to="/property" className={navClass} onClick={close}>
        The property
      </NavLink>
      <NavLink to="/book" className={navClass} onClick={close}>
        Book now
      </NavLink>
    </>
  )

  const account = loading ? null : profile ? (
    <Link to={homePathFor(profile.role)} className={primary} onClick={close}>
      My dashboard
    </Link>
  ) : (
    <>
      <Link to="/login" className={quiet} onClick={close}>
        Sign in
      </Link>
      <Link to="/register" className={primary} onClick={close}>
        Create account
      </Link>
    </>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-champagne/60 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <BrandLogo compact />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links}
          <span className="mx-2 h-6 w-px bg-champagne" aria-hidden="true" />
          {account}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-champagne transition-colors hover:bg-champagne/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage md:hidden"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="flex flex-col gap-2 border-t border-champagne/60 px-4 py-4 md:hidden [&>a]:text-center"
        >
          {links}
          <span className="my-1 h-px bg-champagne/70" aria-hidden="true" />
          {account}
        </nav>
      )}
    </header>
  )
}
