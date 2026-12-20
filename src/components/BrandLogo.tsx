import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function BrandLogo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-champagne text-charcoal">
        <Home className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="font-display text-2xl font-semibold leading-none">
        Casa Feliz <span className="text-charcoal/60">@ Fame</span>
      </span>
    </Link>
  )
}
