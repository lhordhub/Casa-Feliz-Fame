import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center rounded-lg ${compact ? 'gap-2' : 'gap-3'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage`}
    >
      <span
        className={`flex items-center justify-center rounded-full bg-champagne text-charcoal ${compact ? 'h-8 w-8' : 'h-10 w-10'}`}
      >
        <Home className={compact ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
      </span>
      <span className={`font-display font-semibold leading-none ${compact ? 'text-xl' : 'text-2xl'}`}>
        Casa Feliz <span className="text-charcoal/60">@ Fame</span>
      </span>
    </Link>
  )
}
