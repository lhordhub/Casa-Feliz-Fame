import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import { roleLabel } from '../lib/roles'
import BrandLogo from './BrandLogo'
import Button from './ui/Button'

export default function DashboardShell({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const { profile, signOut } = useAuth()

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-champagne/60 bg-ivory">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{profile?.full_name ?? profile?.email}</p>
              <p className="text-xs text-charcoal/60">{profile ? roleLabel(profile.role) : ''}</p>
            </div>
            <Button variant="secondary" onClick={signOut} className="px-4 py-2">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-4xl font-semibold">{title}</h1>
        <div className="mt-8">{children}</div>
      </main>
    </div>
  )
}
