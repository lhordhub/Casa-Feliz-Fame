import { Image } from 'lucide-react'
import type { ReactNode } from 'react'
import BrandLogo from './BrandLogo'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export default function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-eucalyptus p-12 lg:flex">
        <BrandLogo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="flex aspect-[4/5] w-full max-w-md flex-col items-center justify-center gap-3 rounded-3xl border border-champagne bg-ivory/60 text-charcoal/50">
            <Image className="h-10 w-10" aria-hidden="true" />
            <span className="text-sm">Property photo placeholder</span>
          </div>
        </div>
        <p className="font-display text-3xl font-semibold">Welcome to Casa Feliz @ Fame</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandLogo />
          </div>
          <h1 className="font-display text-4xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-charcoal/70">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-charcoal/70">{footer}</div>}
        </div>
      </main>
    </div>
  )
}
