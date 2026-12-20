import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { homePathFor } from '../lib/roles'
import BrandLogo from './BrandLogo'

const linkClass =
  'rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage'

export default function PublicHeader() {
  const { profile, loading } = useAuth()

  return (
    <header className="border-b border-champagne/60 bg-ivory">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <BrandLogo />
        <nav className="flex items-center gap-2" aria-label="Account">
          {loading ? null : profile ? (
            <Link
              to={homePathFor(profile.role)}
              className={`${linkClass} bg-charcoal text-ivory hover:bg-charcoal/90`}
            >
              My dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={`${linkClass} hover:bg-eucalyptus/50`}>
                Sign in
              </Link>
              <Link
                to="/register"
                className={`${linkClass} bg-charcoal text-ivory hover:bg-charcoal/90`}
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
